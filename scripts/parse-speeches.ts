// Downloads each unparsed protocol's XML and extracts <rede> blocks into the
// speeches table.  Each <redner id> attribute is the MdB's Stammdaten ID,
// which is the same ID we already use in mdbs.json — so attribution is a
// straight join with no name matching.
//
//   npm run ingest:speeches
//
// Re-runs are idempotent: protocols with parsed_at set are skipped unless
// REPARSE=1 is exported in the environment.

import { XMLParser } from "fast-xml-parser";
import { pool, tx } from "../db/client";
import { fetchText } from "./_shared";

const REPARSE = process.env.REPARSE === "1";

interface ProtocolRow {
  id: string;
  xml_url: string | null;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  alwaysCreateTextNode: false,
  isArray: (name) =>
    new Set([
      "tagesordnungspunkt",
      "rede",
      "p",
      "kommentar",
      "name",
    ]).has(name),
});

/** Recursively gather text from a parsed node, skipping <kommentar>. */
function collectText(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object") {
    let out = "";
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k.startsWith("@_")) continue;
      if (k === "kommentar") continue;
      if (k === "#text") out += " " + String(v);
      else out += " " + collectText(v);
    }
    return out;
  }
  return "";
}

function normalize(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

interface Speaker {
  id: number | null;
  name: string;
  fraktion: string | null;
  role: string | null;
}

function extractSpeaker(rede: Record<string, unknown>): Speaker {
  // The speaker descriptor lives in the first <p klasse="redner"> which
  // wraps a single <redner> element.
  const ps = (rede.p ?? []) as Record<string, unknown>[];
  const intro = ps.find((p) => p["@_klasse"] === "redner");
  const redner = intro?.redner as Record<string, unknown> | undefined;
  if (!redner) return { id: null, name: "", fraktion: null, role: null };

  const idRaw = redner["@_id"];
  const id = typeof idRaw === "string" && /^\d+$/.test(idRaw) ? Number(idRaw) : null;

  const nameNode = (redner.name ?? [])[0] as Record<string, unknown> | undefined;
  const vorname = (nameNode?.vorname as string | undefined) ?? "";
  const nachname = (nameNode?.nachname as string | undefined) ?? "";
  const namenszusatz = (nameNode?.namenszusatz as string | undefined) ?? "";
  const fraktion = (nameNode?.fraktion as string | undefined) ?? null;
  const rolleNode = nameNode?.rolle as Record<string, unknown> | undefined;
  const role = (rolleNode?.rolle_lang as string | undefined) ?? null;

  const name = normalize(`${vorname} ${namenszusatz} ${nachname}`);
  return { id, name, fraktion, role };
}

function extractRedeText(rede: Record<string, unknown>): string {
  const ps = (rede.p ?? []) as Record<string, unknown>[];
  const parts: string[] = [];
  for (const p of ps) {
    if (p["@_klasse"] === "redner") continue; // skip the speaker intro line
    parts.push(collectText(p));
  }
  return normalize(parts.join(" "));
}

interface ParsedSpeech {
  speechId: string;
  speaker: Speaker;
  agendaTop: string | null;
  agendaTitle: string | null;
  rawText: string;
  wordCount: number;
}

function parseProtocolXml(xml: string, protocolId: string): ParsedSpeech[] {
  const root = parser.parse(xml) as Record<string, unknown>;
  const plen =
    (root.dbtplenarprotokoll as Record<string, unknown> | undefined) ??
    (root.plenarprotokoll as Record<string, unknown> | undefined);
  if (!plen) return [];
  const verlauf = plen.sitzungsverlauf as Record<string, unknown> | undefined;
  if (!verlauf) return [];
  const tops = (verlauf.tagesordnungspunkt ?? []) as Record<string, unknown>[];

  const speeches: ParsedSpeech[] = [];
  for (const top of tops) {
    const topId = (top["@_top-id"] as string | undefined) ?? null;
    // The agenda title is usually the first <p klasse="T_Beratung"> at the
    // top of the TOP.  Best-effort.
    const topPs = (top.p ?? []) as Record<string, unknown>[];
    const titleP = topPs.find(
      (p) =>
        typeof p["@_klasse"] === "string" &&
        /T_(Beratung|Ueberweisung|Wahlvorgang|Abstimmung)/i.test(
          p["@_klasse"] as string,
        ),
    );
    const agendaTitle = titleP ? normalize(collectText(titleP)) : null;

    const reden = (top.rede ?? []) as Record<string, unknown>[];
    for (const rede of reden) {
      const id = (rede["@_id"] as string | undefined) ?? null;
      if (!id) continue;
      const speechId = `${protocolId}/${id}`;
      const speaker = extractSpeaker(rede);
      const rawText = extractRedeText(rede);
      if (!rawText) continue;
      const wordCount = rawText.split(/\s+/).filter(Boolean).length;
      speeches.push({
        speechId,
        speaker,
        agendaTop: topId,
        agendaTitle,
        rawText,
        wordCount,
      });
    }
  }
  return speeches;
}

async function processProtocol(row: ProtocolRow): Promise<number> {
  if (!row.xml_url) {
    console.warn(`  ! ${row.id} has no xml_url`);
    return 0;
  }
  const xml = await fetchText(row.xml_url);
  const speeches = parseProtocolXml(xml, row.id);

  await tx(async (c) => {
    if (REPARSE) {
      await c.query("DELETE FROM speeches WHERE protocol_id = $1", [row.id]);
    }
    for (const s of speeches) {
      await c.query(
        `INSERT INTO speeches (id, protocol_id, mdb_id, redner_name, fraktion,
                               role, agenda_top, agenda_title, raw_text, word_count)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET
           mdb_id       = EXCLUDED.mdb_id,
           redner_name  = EXCLUDED.redner_name,
           fraktion     = EXCLUDED.fraktion,
           role         = EXCLUDED.role,
           agenda_top   = EXCLUDED.agenda_top,
           agenda_title = EXCLUDED.agenda_title,
           raw_text     = EXCLUDED.raw_text,
           word_count   = EXCLUDED.word_count`,
        [
          s.speechId,
          row.id,
          s.speaker.id,
          s.speaker.name || null,
          s.speaker.fraktion,
          s.speaker.role,
          s.agendaTop,
          s.agendaTitle,
          s.rawText,
          s.wordCount,
        ],
      );
    }
    await c.query("UPDATE protocols SET parsed_at = now() WHERE id = $1", [
      row.id,
    ]);
  });

  return speeches.length;
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL not set");
    process.exit(1);
  }

  const { rows } = await pool.query<ProtocolRow>(
    REPARSE
      ? "SELECT id, xml_url FROM protocols ORDER BY date DESC NULLS LAST, wahlperiode DESC, sitzung DESC LIMIT 5"
      : "SELECT id, xml_url FROM protocols WHERE parsed_at IS NULL ORDER BY date DESC NULLS LAST, wahlperiode DESC, sitzung DESC LIMIT 5",
  );
  console.log(`→ ${rows.length} protocol(s) to parse`);

  let totalSpeeches = 0;
  for (const row of rows) {
    try {
      const n = await processProtocol(row);
      totalSpeeches += n;
      console.log(`  ${row.id}: ${n} speeches`);
    } catch (e) {
      console.error(`  ! ${row.id}: ${(e as Error).message}`);
    }
  }

  const { rows: hitRows } = await pool.query<{ joined: string; total: string }>(
    `SELECT count(*) FILTER (WHERE mdb_id IS NOT NULL)::text AS joined,
            count(*)::text AS total
       FROM speeches`,
  );
  const { joined, total } = hitRows[0];
  console.log(
    `\nDone.  ${totalSpeeches} new/updated; speeches in DB: ${total} (joined to MdB: ${joined})`,
  );
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
