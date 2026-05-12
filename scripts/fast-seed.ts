import { readFile } from "node:fs/promises";
import path from "node:path";
import { from as copyFrom } from "pg-copy-streams";
import { pool } from "../db/client";
import type { MdbDataset } from "../src/lib/types";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

function escapeCopy(v: string | null | undefined): string {
  if (v === null || v === undefined) return "\\N";
  return String(v).replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

async function main() {
  const jsonPath = path.resolve(process.cwd(), "public", "data", "mdbs.json");
  const ds = JSON.parse(await readFile(jsonPath, "utf8")) as MdbDataset;
  const mdbs = Object.values(ds.mdbs);
  console.log(`→ bulk-loading ${mdbs.length} MdBs…`);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("TRUNCATE votes; DELETE FROM mdbs;");

    const mdbRows = mdbs.map((m) =>
      [m.id, m.name, m.party, m.wahlkreisNr ?? "\\N", m.bundesland ?? "\\N", m.photoUrl ?? "\\N", m.awUrl ?? "\\N", m.email ?? "\\N", m.webformUrl ?? "\\N"]
        .map((v) => (v === "\\N" ? "\\N" : escapeCopy(String(v))))
        .join("\t"),
    ).join("\n") + "\n";

    const mdbStream = client.query(copyFrom("COPY mdbs (id, name, party, wahlkreis_nr, bundesland, photo_url, aw_url, email, web_form_url) FROM STDIN"));
    await pipeline(Readable.from([mdbRows]), mdbStream);
    console.log(`  inserted ${mdbs.length} MdBs`);

    let voteCount = 0;
    const voteLines: string[] = [];
    for (const m of mdbs) {
      for (const [pollId, vote] of Object.entries(m.votes)) {
        voteLines.push(`${m.id}\t${escapeCopy(pollId)}\t${escapeCopy(vote)}`);
        voteCount++;
      }
    }
    const voteStream = client.query(copyFrom("COPY votes (mdb_id, poll_id, vote) FROM STDIN"));
    await pipeline(Readable.from([voteLines.join("\n") + "\n"]), voteStream);
    console.log(`  inserted ${voteCount} votes`);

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
