import OpenAI from "openai";
import { pool } from "../../../../../db/client";
import { hybridRetrieve, loadMdbContext } from "@/lib/retrieval";
import { mdbDataset } from "@/data/mdbs";
import { dataset } from "@/data/theses";
import { computeMdbStats } from "@/lib/transparency";
import { PARTIES } from "@/lib/parties";
import type { MdbDetail } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHAT_MODEL = process.env.CHAT_MODEL ?? "gpt-5.4-mini";

const narrativeJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["paragraphs", "citations"],
  properties: {
    paragraphs: {
      type: "array",
      items: { type: "string" },
      minItems: 5,
      maxItems: 5,
    },
    citations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "span"],
        properties: {
          id: { type: "string" },
          span: { type: "string" },
        },
      },
    },
  },
} as const;

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const RATE_BUCKET = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
function rateLimited(req: Request, route: string): boolean {
  const key = `${clientIp(req)}:${route}`;
  const now = Date.now();
  const cur = RATE_BUCKET.get(key);
  if (!cur || cur.resetAt < now) {
    RATE_BUCKET.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  cur.count += 1;
  return cur.count > RATE_MAX;
}

interface NarrativeRow {
  body_md: string;
  citations: unknown;
  model: string;
  built_at: Date | string;
}

async function loadCached(mdbId: number): Promise<NarrativeRow | null> {
  try {
    const { rows } = await pool.query<NarrativeRow>(
      `SELECT body_md, citations, model, built_at FROM mdb_narratives WHERE mdb_id = $1`,
      [mdbId],
    );
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ mdbId: string }> },
): Promise<Response> {
  const { mdbId: s } = await ctx.params;
  const mdbId = Number(s);
  if (!Number.isFinite(mdbId)) return jsonError(400, "invalid mdbId");

  const cached = await loadCached(mdbId);
  if (!cached) {
    return new Response(JSON.stringify({ exists: false }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  }
  return Response.json({
    exists: true,
    body: cached.body_md,
    citations: cached.citations,
    model: cached.model,
    builtAt: cached.built_at,
  });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ mdbId: string }> },
): Promise<Response> {
  if (!process.env.OPENAI_API_KEY) return jsonError(503, "OPENAI_API_KEY required");
  if (rateLimited(req, "narrative")) return jsonError(429, "too many requests");

  const { mdbId: s } = await ctx.params;
  const mdbId = Number(s);
  if (!Number.isFinite(mdbId)) return jsonError(400, "invalid mdbId");

  const profile = await loadMdbContext(mdbId);
  if (!profile) return jsonError(404, "MdB not found");

  const mdbDetail: MdbDetail | undefined = mdbDataset.mdbs[mdbId];
  const stats = mdbDetail
    ? computeMdbStats(mdbDetail, dataset.theses)
    : null;

  let chunks: Awaited<ReturnType<typeof hybridRetrieve>> = [];
  try {
    chunks = await hybridRetrieve(
      mdbId,
      "politische Schwerpunkte, Selbstverständnis, häufige Themen, eigene Anträge",
      { topK: 12 },
    );
  } catch {
    chunks = [];
  }

  const partyMeta = (PARTIES as Record<string, { long: string } | undefined>)[profile.party];
  const partyLong = partyMeta?.long ?? profile.party;

  const statsLine = stats
    ? `Parteitreue: ${stats.partyLoyaltyPct}% (${stats.loyaltyMatches}/${stats.loyaltyDenominator}); Wahlprogramm-Treue: ${stats.promiseLoyaltyPct}% (${stats.promiseMatches}/${stats.promiseDenominator}); Abweichungen: ${stats.dissents.length}; No-Show-Quote: ${stats.noShowRate}%.`
    : "(Keine kuratierten Abstimmungsdaten verfügbar.)";

  const sources = chunks.length
    ? chunks
        .map((c, i) => {
          const meta = `${c.date ?? "Datum unbekannt"} · ${c.agendaTitle ?? "TOP"}`;
          return `<context id="S${i + 1}">[${meta}]\n${c.excerpt}</context>`;
        })
        .join("\n")
    : "(Keine Redenausschnitte verfügbar.)";

  const dissentLines = stats
    ? stats.dissents
        .slice(0, 5)
        .map(
          (t, i) =>
            `<vote id="V${i + 1}">${t.pollDate} — ${t.topic}: "${t.thesis}" — abweichend von Fraktionslinie</vote>`,
        )
        .join("\n")
    : "";

  const systemPrompt = `Du bist eine deutsche politische Journalist:in. Schreibe ein nüchternes, faktentreues Kurzporträt eines Bundestags-MdBs in fünf Absätzen (3. Person, Singular).

REGELN:
- Jeder inhaltliche Satz endet mit mindestens einer Quellenmarke in eckigen Klammern, z. B. [S2] oder [V1].
- Erfinde nichts. Wenn die Quellen einen Aspekt nicht hergeben, lasse ihn weg.
- Keine Wertungen, keine Adjektive ohne Quelle.
- Stil: Tagesspiegel/Zeit-Porträt, sachlich.

PERSON: ${profile.name}, ${partyLong}, Wahlkreis ${profile.wahlkreisNr ?? "—"} (${profile.bundesland ?? "—"}).
KENNZAHLEN: ${statsLine}

AUSGABEFORMAT (JSON): { paragraphs: string[5], citations: [{id, span}] }

QUELLEN:
${sources}
${dissentLines}`;

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 60_000);
  let res;
  try {
    res = await openai.responses.create(
      {
        model: CHAT_MODEL,
        instructions: systemPrompt,
        input: `Schreibe das fünf-Absatz-Porträt von ${profile.name} jetzt.`,
        temperature: 0.4,
        max_output_tokens: 1200,
        text: {
          format: {
            type: "json_schema",
            name: "mdb_narrative",
            schema: narrativeJsonSchema as unknown as Record<string, unknown>,
            strict: true,
          },
        },
      },
      { signal: abort.signal },
    );
  } catch (e) {
    clearTimeout(timer);
    return jsonError(502, `model error: ${(e as Error).message}`);
  }
  clearTimeout(timer);

  const text = (res as { output_text?: string }).output_text ?? "{}";
  let parsedOut: { paragraphs: string[]; citations: unknown[] };
  try {
    parsedOut = JSON.parse(text);
  } catch {
    return jsonError(502, "model returned non-JSON");
  }

  const bodyMd = parsedOut.paragraphs.join("\n\n");
  const catalogue: Record<string, unknown> = {};
  chunks.forEach((c, i) => {
    catalogue[`S${i + 1}`] = {
      kind: "speech",
      date: c.date,
      agendaTitle: c.agendaTitle,
      excerpt: c.excerpt,
      pdfUrl: c.pdfUrl,
      speechId: c.speechId,
      protocolId: c.protocolId,
    };
  });
  (stats?.dissents.slice(0, 5) ?? []).forEach((t, i) => {
    catalogue[`V${i + 1}`] = {
      kind: "vote",
      date: t.pollDate,
      topic: t.topic,
      thesis: t.thesis,
    };
  });

  const citationsPayload = {
    items: parsedOut.citations,
    catalogue,
  };

  try {
    await pool.query(
      `INSERT INTO mdb_narratives (mdb_id, body_md, citations, model)
       VALUES ($1, $2, $3::jsonb, $4)
       ON CONFLICT (mdb_id) DO UPDATE
         SET body_md = EXCLUDED.body_md,
             citations = EXCLUDED.citations,
             model = EXCLUDED.model,
             built_at = now()`,
      [mdbId, bodyMd, JSON.stringify(citationsPayload), CHAT_MODEL],
    );
  } catch {
    // cache best-effort
  }

  return Response.json({
    exists: true,
    body: bodyMd,
    citations: citationsPayload,
    model: CHAT_MODEL,
    builtAt: new Date().toISOString(),
  });
}

