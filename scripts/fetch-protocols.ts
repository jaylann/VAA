// Lists Plenarprotokolle from the Bundestag DIP API for WP 20 + 21 and
// upserts metadata (id, sitzung, date, pdf_url, xml_url) into the protocols
// table.  Idempotent — re-run weekly to pick up new sittings.
//
//   DIP_API_KEY=...  npm run ingest:protocols
//
// API docs: https://search.dip.bundestag.de/api/v1/swagger-ui
// The public sandbox key works but is rate-limited; use a real one in prod.

import { pool } from "../db/client";
import { fetchJson, sleep } from "./_shared";

const DIP_BASE = "https://search.dip.bundestag.de/api/v1";
const API_KEY =
  process.env.DIP_API_KEY ?? "rgsaY4U.oZRQKUHdJhF9qguHMkwCGIoLaqEcaHjYLF";
const WAHLPERIODEN = [20, 21] as const;

interface Fundstelle {
  pdf_url?: string | null;
  xml_url?: string | null;
  datum?: string | null;
  dokumentart?: string | null;
}

interface Protocol {
  id: string;
  dokumentnummer?: string | null;
  wahlperiode: number;
  datum?: string | null;
  fundstelle?: Fundstelle | null;
}

interface ListResponse {
  documents: Protocol[];
  cursor?: string;
  numFound: number;
}

function deriveXmlUrl(p: Protocol): string | null {
  if (p.fundstelle?.xml_url) return p.fundstelle.xml_url;
  const pdf = p.fundstelle?.pdf_url;
  if (!pdf) return null;
  return pdf.replace(/\.pdf(\?.*)?$/, ".xml$1");
}

function sitzungFromNumber(nr: string | null | undefined): number | null {
  if (!nr) return null;
  // "20/210"  → 210
  const m = nr.match(/\/(\d+)\s*$/);
  return m ? Number(m[1]) : null;
}

async function fetchPage(wp: number, cursor?: string): Promise<ListResponse> {
  const url = new URL(`${DIP_BASE}/plenarprotokoll`);
  url.searchParams.set("apikey", API_KEY);
  url.searchParams.set("f.wahlperiode", String(wp));
  if (cursor) url.searchParams.set("cursor", cursor);
  return fetchJson<ListResponse>(url.toString(), {
    headers: { Accept: "application/json" },
  });
}

async function upsert(p: Protocol): Promise<void> {
  const xmlUrl = deriveXmlUrl(p);
  const sitzung = sitzungFromNumber(p.dokumentnummer ?? null);
  if (sitzung == null) return; // skip non-sitting entries

  await pool.query(
    `INSERT INTO protocols (id, wahlperiode, sitzung, date, pdf_url, xml_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO UPDATE SET
       wahlperiode = EXCLUDED.wahlperiode,
       sitzung     = EXCLUDED.sitzung,
       date        = EXCLUDED.date,
       pdf_url     = EXCLUDED.pdf_url,
       xml_url     = EXCLUDED.xml_url`,
    [
      p.id,
      p.wahlperiode,
      sitzung,
      p.datum ?? p.fundstelle?.datum ?? null,
      p.fundstelle?.pdf_url ?? null,
      xmlUrl,
    ],
  );
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL not set");
    process.exit(1);
  }

  let total = 0;
  for (const wp of WAHLPERIODEN) {
    console.log(`→ WP ${wp}`);
    let cursor: string | undefined;
    let prevCursor: string | undefined;
    while (true) {
      const page = await fetchPage(wp, cursor);
      for (const p of page.documents) await upsert(p);
      total += page.documents.length;
      console.log(`  +${page.documents.length} (cumulative ${total})`);
      if (!page.cursor || page.cursor === prevCursor || page.documents.length === 0) {
        break;
      }
      prevCursor = cursor;
      cursor = page.cursor;
      await sleep(200);
    }
  }

  const { rows } = await pool.query<{ count: string }>(
    "SELECT count(*)::text FROM protocols",
  );
  console.log(`protocols in DB: ${rows[0].count}`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
