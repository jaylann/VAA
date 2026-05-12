import OpenAI from "openai";
import { z } from "zod";

import { hybridRetrieve, loadMdbContext } from "@/lib/retrieval";
import {
  buildPersonaSystemPrompt,
  buildVotesBlock,
  personaJsonSchema,
} from "@/lib/persona";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHAT_MODEL = process.env.CHAT_MODEL ?? "gpt-5.4-mini";

const Body = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(40),
});

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// Best-effort in-memory IP+route rate limiter. Resets on process restart.
const RATE_BUCKET = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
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

export async function POST(
  req: Request,
  ctx: { params: Promise<{ mdbId: string }> },
): Promise<Response> {
  if (!process.env.OPENAI_API_KEY) {
    return jsonError(503, "OPENAI_API_KEY required");
  }
  if (rateLimited(req, "chat")) return jsonError(429, "too many requests");

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 200_000) {
    return jsonError(413, "payload too large");
  }

  const { mdbId: mdbIdStr } = await ctx.params;
  const mdbId = Number(mdbIdStr);
  if (!Number.isFinite(mdbId)) return jsonError(400, "invalid mdbId");

  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return jsonError(400, "invalid json");
  }
  if (!parsed.success) return jsonError(400, parsed.error.message);

  // Cap to last 20 messages to bound token cost.
  const messages = parsed.data.messages.slice(-20);
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser) return jsonError(400, "no user message");

  const profile = await loadMdbContext(mdbId);
  if (!profile) return jsonError(404, "MdB not found");

  let chunks: Awaited<ReturnType<typeof hybridRetrieve>> = [];
  let votes: Awaited<ReturnType<typeof buildVotesBlock>> = [];
  try {
    [chunks, votes] = await Promise.all([
      hybridRetrieve(profile.id, lastUser.content, { topK: 8 }),
      buildVotesBlock(profile.id),
    ]);
  } catch {
    chunks = [];
    votes = [];
  }

  const systemPrompt = buildPersonaSystemPrompt({
    profile,
    chunks,
    votes,
    mode: "qa",
  });

  const citationCatalogue: Record<string, unknown> = {};
  chunks.forEach((c, i) => {
    citationCatalogue[`S${i + 1}`] = {
      kind: "speech",
      date: c.date,
      agendaTitle: c.agendaTitle,
      excerpt: c.excerpt,
      pdfUrl: c.pdfUrl,
      speechId: c.speechId,
      protocolId: c.protocolId,
      chunkIdx: c.chunkIdx,
    };
  });
  votes.forEach((v, i) => {
    citationCatalogue[`V${i + 1}`] = {
      kind: "vote",
      date: v.date,
      topic: v.topic,
      thesis: v.thesis,
      vote: v.vote,
      partyLine: v.partyLine,
      promisedPosition: v.promisedPosition,
      divergedFromParty: v.divergedFromParty,
    };
  });

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const abort = new AbortController();
  const wallClockTimer = setTimeout(() => abort.abort(), 60_000);
  let stream;
  try {
    stream = await openai.responses.create(
      {
        model: CHAT_MODEL,
        instructions: systemPrompt,
        input: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: 0.5,
        stream: true,
        max_output_tokens: 800,
        text: {
          format: {
            type: "json_schema",
            name: "persona_turn",
            schema: personaJsonSchema as unknown as Record<string, unknown>,
            strict: true,
          },
        },
      },
      { signal: abort.signal },
    );
  } catch (e) {
    clearTimeout(wallClockTimer);
    return jsonError(502, `model error: ${(e as Error).message}`);
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      try {
        send("citations", citationCatalogue);

        let full = "";
        let lastEmitted = "";
        let finalParsed: {
          answer: string;
          citations: unknown[];
          meta_response: string | null;
        } | null = null;

        for await (const ev of stream) {
          const e = ev as { type?: string; delta?: string };
          if (e.type === "response.output_text.delta" && typeof e.delta === "string") {
            full += e.delta;
            const m = full.match(/"answer"\s*:\s*"((?:\\.|[^"\\])*)/);
            if (m) {
              const current = m[1]
                .replace(/\\"/g, '"')
                .replace(/\\n/g, "\n")
                .replace(/\\\\/g, "\\");
              if (current.length > lastEmitted.length) {
                send("delta", current.slice(lastEmitted.length));
                lastEmitted = current;
              }
            }
          }
        }

        try {
          finalParsed = JSON.parse(full);
        } catch {
          finalParsed = null;
        }
        if (finalParsed) send("final", finalParsed);
        send("done", {});
      } catch (e) {
        try {
          send("error", { message: (e as Error).message });
        } catch {
          // ignore
        }
      } finally {
        clearTimeout(wallClockTimer);
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
