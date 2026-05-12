// Chunks unembedded speeches (paragraph-aware, soft cap ~1000 tokens with
// ~150 token overlap) and writes OpenAI text-embedding-3-large vectors into
// the speech_chunks table.
//
//   OPENAI_API_KEY=...  npm run ingest:embeddings
//
// Resumable: skips speeches whose embedded_at is set.  Use REEMBED=1 to wipe
// and recompute everything.

import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { pool, toVectorLiteral, tx } from "../db/client";
import { mapConcurrent, sleep } from "./_shared";

const MODEL = "text-embedding-3-large";
const TARGET_TOKENS = 1000;
const OVERLAP_TOKENS = 150;
const BATCH = 64; // OpenAI accepts up to 2048; keep conservative
const CONCURRENCY = 4;
const REEMBED = process.env.REEMBED === "1";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Rough heuristic: 1 token ≈ 4 characters for German prose.  Avoids pulling
// in tiktoken just for chunk boundaries.
const approxTokens = (s: string) => Math.ceil(s.length / 4);

interface SpeechRow {
  id: string;
  mdb_id: number | null;
  raw_text: string;
}

interface Chunk {
  chunkIdx: number;
  text: string;
  tokenCount: number;
}

function chunkSpeech(text: string): Chunk[] {
  const paragraphs = text
    .split(/(?<=[.!?])\s+/) // sentence-ish split — speeches lack \n\n
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: Chunk[] = [];
  let buf: string[] = [];
  let bufTokens = 0;
  let idx = 0;

  const flush = () => {
    if (!buf.length) return;
    const t = buf.join(" ");
    chunks.push({ chunkIdx: idx++, text: t, tokenCount: approxTokens(t) });
  };

  for (const para of paragraphs) {
    const pT = approxTokens(para);
    if (bufTokens + pT > TARGET_TOKENS && buf.length) {
      flush();
      // build overlap from tail of previous buffer
      let overlap: string[] = [];
      let oT = 0;
      for (let i = buf.length - 1; i >= 0 && oT < OVERLAP_TOKENS; i--) {
        overlap.unshift(buf[i]);
        oT += approxTokens(buf[i]);
      }
      buf = overlap;
      bufTokens = oT;
    }
    buf.push(para);
    bufTokens += pT;
  }
  flush();
  return chunks;
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  let attempt = 0;
  let backoff = 500;
  while (true) {
    try {
      const res = await openai.embeddings.create({ model: MODEL, input: texts });
      return res.data.map((d) => d.embedding);
    } catch (e) {
      const status = (e as { status?: number }).status;
      if ((status === 429 || (status ?? 0) >= 500) && attempt < 5) {
        await sleep(backoff);
        backoff = Math.min(backoff * 2, 30_000);
        attempt += 1;
        continue;
      }
      throw e;
    }
  }
}

async function processSpeech(row: SpeechRow): Promise<number> {
  const chunks = chunkSpeech(row.raw_text);
  if (!chunks.length) {
    await pool.query(
      "UPDATE speeches SET embedded_at = now() WHERE id = $1",
      [row.id],
    );
    return 0;
  }

  const embeddings: number[][] = [];
  for (let i = 0; i < chunks.length; i += BATCH) {
    const slice = chunks.slice(i, i + BATCH);
    const out = await embedBatch(slice.map((c) => c.text));
    embeddings.push(...out);
  }

  await tx(async (c) => {
    await c.query("DELETE FROM speech_chunks WHERE speech_id = $1", [row.id]);
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      await c.query(
        `INSERT INTO speech_chunks
           (speech_id, mdb_id, chunk_idx, text, token_count, embedding)
         VALUES ($1,$2,$3,$4,$5,$6::vector)`,
        [
          row.id,
          row.mdb_id,
          ch.chunkIdx,
          ch.text,
          ch.tokenCount,
          toVectorLiteral(embeddings[i]),
        ],
      );
    }
    await c.query("UPDATE speeches SET embedded_at = now() WHERE id = $1", [
      row.id,
    ]);
  });

  return chunks.length;
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL not set");
    process.exit(1);
  }
  if (!process.env.OPENAI_API_KEY) {
    console.error("OPENAI_API_KEY not set");
    process.exit(1);
  }

  if (REEMBED) {
    await pool.query("UPDATE speeches SET embedded_at = NULL");
    await pool.query("TRUNCATE speech_chunks RESTART IDENTITY");
  }

  const promFile = path.join(__dirname, "data", "prominent-mdbs.json");
  let prominentIds: number[] | null = null;
  if (process.env.EMBED_ALL !== "1" && fs.existsSync(promFile)) {
    prominentIds = JSON.parse(fs.readFileSync(promFile, "utf8"));
    console.log(
      `[embed] Restricting to ${prominentIds!.length} prominent MdBs (EMBED_ALL=1 to override)`,
    );
  }

  const { rows } = prominentIds
    ? await pool.query<SpeechRow>(
        `SELECT id, mdb_id, raw_text
           FROM speeches
          WHERE embedded_at IS NULL
            AND mdb_id IS NOT NULL
            AND word_count >= 20
            AND mdb_id = ANY($1::int[])
          ORDER BY id`,
        [prominentIds],
      )
    : await pool.query<SpeechRow>(
        `SELECT id, mdb_id, raw_text
           FROM speeches
          WHERE embedded_at IS NULL
            AND mdb_id IS NOT NULL
            AND word_count >= 20
          ORDER BY id`,
      );
  console.log(`→ ${rows.length} speeches to embed`);

  let totalChunks = 0;
  await mapConcurrent(
    rows,
    async (row, i) => {
      try {
        const n = await processSpeech(row);
        totalChunks += n;
        if (i % 25 === 0) console.log(`  ${i}/${rows.length} (${totalChunks} chunks)`);
      } catch (e) {
        console.error(`  ! ${row.id}: ${(e as Error).message}`);
      }
    },
    CONCURRENCY,
  );

  const { rows: count } = await pool.query<{ count: string }>(
    "SELECT count(*)::text FROM speech_chunks",
  );
  console.log(`\nDone.  speech_chunks rows: ${count[0].count}`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
