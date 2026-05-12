import { readFile } from "node:fs/promises";
import { pool } from "../db/client";
import { from as copyFrom } from "pg-copy-streams";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

type Bio = { id: number; name: string; party: string; bio: string };

function escapeCopy(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

// Split a bio into ~3 paragraph-aware chunks of roughly equal size.
function chunkBio(bio: string): string[] {
  const paras = bio.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (paras.length <= 1) {
    const sentences = bio.split(/(?<=[.!?])\s+/);
    const out: string[] = [];
    const size = Math.max(1, Math.ceil(sentences.length / 3));
    for (let i = 0; i < sentences.length; i += size) out.push(sentences.slice(i, i + size).join(" "));
    return out;
  }
  const out: string[] = [];
  const size = Math.max(1, Math.ceil(paras.length / 3));
  for (let i = 0; i < paras.length; i += size) out.push(paras.slice(i, i + size).join("\n\n"));
  return out;
}

async function main() {
  const path = process.argv[2] ?? "scripts/data/bios.json";
  const bios = JSON.parse(await readFile(path, "utf8")) as Bio[];
  console.log(`→ loading ${bios.length} bios`);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. One synthetic protocol for the web-research corpus
    const protoId = "web-recherche-2025";
    await client.query(
      `INSERT INTO protocols (id, wahlperiode, sitzung, date, pdf_url, xml_url)
       VALUES ($1, 21, 0, '2025-09-01'::date, NULL, NULL)
       ON CONFLICT (id) DO NOTHING`,
      [protoId],
    );
    console.log(`  protocol id ${protoId}`);

    // 2. Insert one speech per MdB; track speech_id
    await client.query(`DELETE FROM speeches WHERE protocol_id = $1`, [protoId]);
    const speechIds = new Map<number, string>();
    for (const b of bios) {
      const speechId = `web-${b.id}`;
      const r = await client.query<{ id: string }>(
        `INSERT INTO speeches (id, protocol_id, mdb_id, redner_name, fraktion, role, agenda_top, agenda_title, raw_text, word_count)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id`,
        [
          speechId,
          protoId,
          b.id,
          b.name,
          b.party,
          "MdB",
          "WEB-RECHERCHE",
          "Öffentliches Positionspapier (Web-Recherche)",
          b.bio,
          b.bio.split(/\s+/).length,
        ],
      );
      speechIds.set(b.id, r.rows[0].id);
    }
    console.log(`  inserted ${speechIds.size} speeches`);

    // 3. Bulk-COPY chunks
    const lines: string[] = [];
    let chunkCount = 0;
    for (const b of bios) {
      const speechId = speechIds.get(b.id)!;
      const chunks = chunkBio(b.bio);
      for (let i = 0; i < chunks.length; i++) {
        // speech_id, mdb_id, chunk_idx, text, token_count, embedding (NULL)
        lines.push(
          [
            speechId,
            b.id,
            i,
            escapeCopy(chunks[i]),
            Math.ceil(chunks[i].length / 4),
            "\\N",
          ].join("\t"),
        );
        chunkCount++;
      }
    }
    const copySql = "COPY speech_chunks (speech_id, mdb_id, chunk_idx, text, token_count, embedding) FROM STDIN";
    const stream = client.query(copyFrom(copySql));
    await pipeline(Readable.from([lines.join("\n") + "\n"]), stream);
    console.log(`  inserted ${chunkCount} chunks (NULL embeddings — lexical only)`);

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  await pool.end();
  console.log("Done.");
}

main().catch((e) => { console.error(e); process.exit(1); });
