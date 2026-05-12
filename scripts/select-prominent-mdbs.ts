import fs from 'fs';
import path from 'path';
import { query, pool } from '../db/client';

// Picks ~50 prominent MdBs:
// 1. All Fraktionsvorsitzende / stellvertretende — heuristic: count speeches; top 5 per party.
// 2. Top-N speakers overall (by speech count), capped per party.
// Output: scripts/data/prominent-mdbs.json (number[]).

async function main() {
  const PER_PARTY_TOP = 5;
  const rows = await query<{ id: number; party: string; speech_count: number }>(`
    SELECT m.id, m.party, COUNT(s.id)::int as speech_count
    FROM mdbs m LEFT JOIN speeches s ON s.mdb_id = m.id
    GROUP BY m.id, m.party
    ORDER BY speech_count DESC
  `);
  const byParty = new Map<string, number[]>();
  for (const r of rows) {
    const list = byParty.get(r.party) ?? [];
    if (list.length < PER_PARTY_TOP) list.push(r.id);
    byParty.set(r.party, list);
  }
  const ids = Array.from(byParty.values()).flat();
  const outDir = path.join(__dirname, 'data');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'prominent-mdbs.json'), JSON.stringify(ids, null, 2));
  console.log(`Wrote ${ids.length} prominent MdB IDs to scripts/data/prominent-mdbs.json`);
  await pool.end();
}
main().catch(e => { console.error(e); process.exit(1); });
