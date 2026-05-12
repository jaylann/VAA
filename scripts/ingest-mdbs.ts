// Folds public/data/mdbs.json into the Postgres `mdbs` + `votes` tables.
// Run after `npm run ingest:mdbs` (which still produces the JSON snapshot).
//
//   npm run ingest:mdbs-db

import { readFile } from "node:fs/promises";
import path from "node:path";

import { pool, tx } from "../db/client";
import type { MdbDataset } from "../src/lib/types";

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL not set");
    process.exit(1);
  }
  const jsonPath = path.resolve(process.cwd(), "public", "data", "mdbs.json");
  const ds = JSON.parse(await readFile(jsonPath, "utf8")) as MdbDataset;

  const mdbs = Object.values(ds.mdbs);
  console.log(`→ upserting ${mdbs.length} MdBs…`);

  await tx(async (c) => {
    for (const m of mdbs) {
      await c.query(
        `INSERT INTO mdbs (id, name, party, wahlkreis_nr, bundesland,
                           photo_url, aw_url, email, web_form_url)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO UPDATE SET
           name         = EXCLUDED.name,
           party        = EXCLUDED.party,
           wahlkreis_nr = EXCLUDED.wahlkreis_nr,
           bundesland   = EXCLUDED.bundesland,
           photo_url    = EXCLUDED.photo_url,
           aw_url       = EXCLUDED.aw_url,
           email        = EXCLUDED.email,
           web_form_url = EXCLUDED.web_form_url`,
        [
          m.id,
          m.name,
          m.party,
          m.wahlkreisNr,
          m.bundesland || null,
          m.photoUrl,
          m.awUrl,
          m.email,
          m.webformUrl,
        ],
      );
    }

    // Rebuild votes from scratch — small table, simpler than diffing.
    await c.query("TRUNCATE votes");
    let voteCount = 0;
    for (const m of mdbs) {
      for (const [pollId, vote] of Object.entries(m.votes)) {
        await c.query(
          `INSERT INTO votes (mdb_id, poll_id, vote) VALUES ($1, $2, $3)`,
          [m.id, pollId, vote],
        );
        voteCount += 1;
      }
    }
    console.log(`  inserted ${voteCount} vote rows`);
  });

  await pool.end();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
