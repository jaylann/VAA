// Fetches per-MdB voting data and contact details for the 8 curated polls,
// joins with a vendored PLZ→Wahlkreis mapping, and emits
// public/data/mdbs.json + public/data/plz-wk.json.
//
// Run via:  npm run ingest:mdbs
//
// Network: hits abgeordnetenwatch.de three ways
//   1) /candidacies-mandates?parliament_period=161&type=mandate  → roster
//   2) /polls/{pollId}?related_data=votes                         → per-mandate votes
//   3) /politicians/{id}                                          → email, photo
// Honors $MDBS_CACHE_DIR for sandboxed reruns.

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type {
  FraktionKey,
  IndividualVote,
  MdbDataset,
  MdbDetail,
  WahlkreisIndex,
} from "../src/lib/types";
import { CURATION } from "./curation.ts";

const API_BASE = "https://www.abgeordnetenwatch.de/api/v2";
const PARLIAMENT_PERIOD = 161 as const;
const CONCURRENCY = 2;
const MAX_RETRIES = 6;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Minimal API response shapes
// ---------------------------------------------------------------------------

interface RawMandate {
  id: number;
  politician: { id: number; label: string; abgeordnetenwatch_url: string };
  fraction_membership:
    | { fraction: { label: string }; valid_until: string | null }[]
    | null;
  electoral_data: {
    constituency?: { id: number; label: string } | null;
    electoral_list?: { id: number; label: string } | null;
    mandate_won?: string | null;
  };
  type: string;
}

/** "231 - Amberg (Bundestag 2025 - 2029)" → {nr:231, name:"Amberg"} */
function parseConstituencyLabel(
  label: string,
): { nr: number; name: string } | null {
  const m = label.match(/^\s*(\d+)\s*[-–]\s*(.+?)\s*\(Bundestag/);
  if (!m) return null;
  return { nr: Number(m[1]), name: m[2].trim() };
}

interface RawMandatesResponse {
  data: RawMandate[];
}

interface RawVoteEntry {
  vote: IndividualVote;
  mandate: { id: number } | null;
}

interface RawPollData {
  id: number;
  related_data?: { votes?: RawVoteEntry[] };
}

interface RawPollResponse {
  data: RawPollData;
}

interface RawPolitician {
  id: number;
  abgeordnetenwatch_url: string;
  field_email?: string | null;
  field_url_external?: string | null;
  qid_wikidata?: string | null;
  field_picture?: { source_url?: string } | null;
}

interface RawPoliticianResponse {
  data: RawPolitician;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mapFractionLabel(label: string): FraktionKey | null {
  if (label.includes("CDU") || label.includes("CSU")) return "cdu_csu";
  if (label.includes("SPD")) return "spd";
  if (label.includes("AfD")) return "afd";
  if (label.includes("Grün") || label.includes("GRÜN")) return "gruene";
  if (label.includes("Linke") || label.includes("LINKE")) return "linke";
  return null;
}

function bundeslandFromList(label: string | undefined): string {
  if (!label) return "";
  // Landesliste labels look like "Landesliste Bayern - Bündnis 90/Die Grünen"
  const m = label.match(/Landesliste\s+([^\s-]+(?:[\s-][A-ZÄÖÜ][a-zäöüß-]+)?)/);
  return m ? m[1].trim() : "";
}

async function fetchJson<T>(url: string, cacheDir?: string, cacheKey?: string): Promise<T> {
  if (cacheDir && cacheKey) {
    const cached = path.join(cacheDir, cacheKey);
    if (existsSync(cached)) {
      return JSON.parse(await readFile(cached, "utf8")) as T;
    }
  }
  let attempt = 0;
  let backoff = 500;
  while (true) {
    const res = await fetch(url);
    if (res.ok) {
      const json = (await res.json()) as T;
      if (cacheDir && cacheKey) {
        await writeFile(path.join(cacheDir, cacheKey), JSON.stringify(json));
      }
      return json;
    }
    if (res.status === 429 && attempt < MAX_RETRIES) {
      const retryAfter = Number(res.headers.get("retry-after"));
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : backoff;
      await sleep(wait);
      backoff = Math.min(backoff * 2, 30_000);
      attempt += 1;
      continue;
    }
    throw new Error(`${url} → ${res.status}`);
  }
}

async function mapConcurrent<I, O>(
  inputs: I[],
  worker: (i: I, idx: number) => Promise<O>,
  concurrency: number,
): Promise<O[]> {
  const out: O[] = new Array(inputs.length);
  let cursor = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const i = cursor++;
      if (i >= inputs.length) return;
      out[i] = await worker(inputs[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const cacheDir = process.env.MDBS_CACHE_DIR;

  console.log("→ fetching mandates…");
  const mandates = await fetchJson<RawMandatesResponse>(
    `${API_BASE}/candidacies-mandates?parliament_period=${PARLIAMENT_PERIOD}&type=mandate&range_end=999`,
    cacheDir,
    "mandates.json",
  );
  console.log(`  got ${mandates.data.length} mandates`);

  // Build a mandate.id → fraction map for vote joining (prefer current/valid_until=null membership).
  const mandateFraction = new Map<number, FraktionKey>();
  for (const m of mandates.data) {
    const fm =
      m.fraction_membership?.find((x) => x.valid_until === null) ??
      m.fraction_membership?.[0];
    const lbl = fm?.fraction.label ?? "";
    const k = mapFractionLabel(lbl);
    if (k) mandateFraction.set(m.id, k);
  }

  // ---- per-poll per-mandate votes ----
  console.log("→ fetching per-mandate votes for", CURATION.length, "polls…");
  const votesPerPoll: Record<number, Map<number, IndividualVote>> = {};
  for (const c of CURATION) {
    const res = await fetchJson<RawPollResponse>(
      `${API_BASE}/polls/${c.pollId}?related_data=votes`,
      cacheDir,
      `poll-${c.pollId}.json`,
    );
    const map = new Map<number, IndividualVote>();
    for (const v of res.data.related_data?.votes ?? []) {
      if (v.mandate) map.set(v.mandate.id, v.vote);
    }
    votesPerPoll[c.pollId] = map;
    if (!cacheDir) await sleep(250);
  }

  // ---- assemble MdbDetail records ----
  // NOTE: skipping /politicians/{id} fetch — the abgeordnetenwatch.de API
  // doesn't expose personal email or photo through any documented field
  // (privacy policy), so 630 extra requests would yield only nulls.
  // The politician's `abgeordnetenwatch_url` is already in the mandate
  // response and doubles as our "contact" entry point (it hosts a public
  // "Frage stellen" form on each profile).

  const mdbs: Record<number, MdbDetail> = {};
  const wahlkreise: Record<number, WahlkreisIndex> = {};

  // First pass: assemble MdBs + index Wahlkreise.
  for (const m of mandates.data) {
    const party = mandateFraction.get(m.id);
    if (!party) continue;

    const cParse = m.electoral_data.constituency?.label
      ? parseConstituencyLabel(m.electoral_data.constituency.label)
      : null;
    const bundesland = bundeslandFromList(
      m.electoral_data.electoral_list?.label,
    );
    const isDirekt = m.electoral_data.mandate_won === "constituency";
    const wkNr = isDirekt && cParse ? cParse.nr : null;

    const votes: Record<number, IndividualVote> = {};
    for (const c of CURATION) {
      const v = votesPerPoll[c.pollId].get(m.id);
      if (v) votes[c.pollId] = v;
    }

    mdbs[m.politician.id] = {
      id: m.politician.id,
      name: m.politician.label,
      party,
      wahlkreisNr: wkNr,
      bundesland,
      photoUrl: null,
      awUrl: m.politician.abgeordnetenwatch_url,
      email: null,
      webformUrl: m.politician.abgeordnetenwatch_url,
      votes,
    };

    if (cParse) {
      if (!wahlkreise[cParse.nr]) {
        wahlkreise[cParse.nr] = {
          nr: cParse.nr,
          name: cParse.name,
          bundesland: "",
          direktMdbId: null,
          listenMdbIds: [],
        };
      }
      const wk = wahlkreise[cParse.nr];
      // Prefer a non-empty bundesland (Listen-MdBs carry it via electoral_list).
      if (!wk.bundesland && bundesland) wk.bundesland = bundesland;
      if (isDirekt) wk.direktMdbId = m.politician.id;
      else if (!wk.listenMdbIds.includes(m.politician.id))
        wk.listenMdbIds.push(m.politician.id);
    }
  }

  // Second pass: backfill bundesland for Direkt-MdBs from their Wahlkreis index.
  for (const mdb of Object.values(mdbs)) {
    if (!mdb.bundesland && mdb.wahlkreisNr != null) {
      const bl = wahlkreise[mdb.wahlkreisNr]?.bundesland;
      if (bl) mdb.bundesland = bl;
    }
  }

  const here = path.dirname(fileURLToPath(import.meta.url));

  // ---- WK→Bundesland (from vendored Bundeswahlleiterin strukturdaten) ----
  const wkBlPath = path.join(here, "data", "wk-bundesland.csv");
  if (existsSync(wkBlPath)) {
    const lines = (await readFile(wkBlPath, "utf8")).split(/\r?\n/);
    for (const line of lines) {
      const [wkRaw, land] = line.split(",");
      const wk = Number(wkRaw);
      if (!Number.isFinite(wk) || !land) continue;
      const wkRec = wahlkreise[wk];
      if (wkRec && !wkRec.bundesland) wkRec.bundesland = land.trim();
    }
    // Backfill any MdB still missing a bundesland.
    for (const mdb of Object.values(mdbs)) {
      if (!mdb.bundesland && mdb.wahlkreisNr != null) {
        const bl = wahlkreise[mdb.wahlkreisNr]?.bundesland;
        if (bl) mdb.bundesland = bl;
      }
    }
    console.log(`→ loaded WK→Bundesland for ${lines.length} Wahlkreise`);
  }

  // ---- PLZ→WK mapping (from vendored CSV) ----
  const csvPath = path.join(here, "data", "plz-wk.csv");
  const plzToWk: Record<string, number[]> = {};
  if (existsSync(csvPath)) {
    const csv = await readFile(csvPath, "utf8");
    const lines = csv.split(/\r?\n/).slice(1);
    for (const line of lines) {
      if (!line) continue;
      const [plz, wkRaw] = line.split(",");
      const wk = Number(wkRaw);
      if (!plz || !Number.isFinite(wk)) continue;
      if (!plzToWk[plz]) plzToWk[plz] = [];
      if (!plzToWk[plz].includes(wk)) plzToWk[plz].push(wk);
    }
    console.log(`  loaded ${Object.keys(plzToWk).length} PLZs`);
  } else {
    console.warn(
      `! ${csvPath} missing — emitting empty PLZ index. Download from Bundeswahlleiterin (Datenlizenz Deutschland 2.0).`,
    );
  }

  const dataset: MdbDataset = { wahlkreise, mdbs, plzToWk };
  const outDir = path.resolve(here, "..", "public", "data");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "mdbs.json");
  await writeFile(outPath, JSON.stringify(dataset) + "\n", "utf8");

  console.log(
    `\nWrote ${Object.keys(mdbs).length} MdBs across ${Object.keys(wahlkreise).length} Wahlkreise to ${outPath}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
