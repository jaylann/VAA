// Fetches the 8 curated polls from abgeordnetenwatch.de, aggregates votes
// by Fraktion, joins them with hand-curated thesis text + Wahlprogramm
// quotes, and writes public/data/theses.json conforming to `Dataset`.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

import type {
  Dataset,
  FractionEntry,
  FraktionKey,
  FraktionPosition,
  Thesis,
  VoteTally,
} from "../src/lib/types";
import { CURATION, type CuratedPoll } from "./curation.ts";

const API_BASE = "https://www.abgeordnetenwatch.de/api/v2";
const PARLIAMENT_PERIOD = 161 as const;

// ---------------------------------------------------------------------------
// Minimal API response shapes (only the fields we need)
// ---------------------------------------------------------------------------

type RawVoteValue = "yes" | "no" | "abstain" | "no_show";

interface RawFraction {
  id: number;
  label: string;
}

interface RawVote {
  vote: RawVoteValue;
  fraction: RawFraction | null;
}

interface RawPollData {
  id: number;
  label: string;
  field_poll_date: string; // "YYYY-MM-DD"
  abgeordnetenwatch_url: string;
  related_data?: {
    votes?: RawVote[];
  };
}

interface RawPollResponse {
  data: RawPollData;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function mapFractionLabel(label: string): FraktionKey | null {
  // Order matters: "CDU/CSU" must match before generic "CDU".
  if (label.includes("CDU") || label.includes("CSU")) return "cdu_csu";
  if (label.includes("SPD")) return "spd";
  if (label.includes("AfD")) return "afd";
  if (label.includes("Grün") || label.includes("GRÜN")) return "gruene";
  if (label.includes("Linke") || label.includes("LINKE")) return "linke";
  return null;
}

function emptyTally(): VoteTally {
  return { yes: 0, no: 0, abstain: 0, no_show: 0 };
}

function derivePosition(tally: VoteTally): FraktionPosition {
  if (tally.yes > tally.no) return "yes";
  if (tally.no > tally.yes) return "no";
  return "split";
}

async function fetchPoll(pollId: number, cacheDir?: string): Promise<RawPollData> {
  // Optional local cache: if `cacheDir/<pollId>.json` exists, use it.
  // This lets the script run inside restricted network sandboxes when the
  // JSON has been pre-downloaded with curl. Otherwise hits the live API.
  if (cacheDir) {
    const cached = path.join(cacheDir, `${pollId}.json`);
    if (existsSync(cached)) {
      const raw = await readFile(cached, "utf8");
      return (JSON.parse(raw) as RawPollResponse).data;
    }
  }
  const url = `${API_BASE}/polls/${pollId}?related_data=votes`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch poll ${pollId}: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as RawPollResponse;
  return json.data;
}

function buildFractionEntries(
  votes: RawVote[],
  curated: CuratedPoll,
): Record<FraktionKey, FractionEntry> {
  const tallies: Record<FraktionKey, VoteTally> = {
    cdu_csu: emptyTally(),
    spd: emptyTally(),
    afd: emptyTally(),
    gruene: emptyTally(),
    linke: emptyTally(),
  };

  for (const v of votes) {
    if (!v.fraction) continue;
    const key = mapFractionLabel(v.fraction.label);
    if (!key) continue; // Ignore fraktionslos / others
    tallies[key][v.vote] += 1;
  }

  const keys: FraktionKey[] = ["cdu_csu", "spd", "afd", "gruene", "linke"];
  const entries = {} as Record<FraktionKey, FractionEntry>;
  for (const k of keys) {
    const tally = tallies[k];
    const c = curated.fractions[k];
    entries[k] = {
      position: derivePosition(tally),
      tally,
      platformQuote: c.platformQuote,
      platformSource: c.platformSource,
      broken: c.broken,
      ...(c.promisedPosition ? { promisedPosition: c.promisedPosition } : {}),
    };
  }
  return entries;
}

function formatRow(t: Thesis): string {
  const cells = (["cdu_csu", "spd", "afd", "gruene", "linke"] as FraktionKey[])
    .map((k) => `${k}=${t.fractions[k].position}`)
    .join("  ");
  return `[${t.pollId}] ${t.id.padEnd(34)} ${cells}`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const theses: Thesis[] = [];
  const cacheDir = process.env.POLLS_CACHE_DIR;

  for (let i = 0; i < CURATION.length; i++) {
    const curated = CURATION[i];
    if (i > 0 && !cacheDir) await sleep(300);
    const raw = await fetchPoll(curated.pollId, cacheDir);
    const votes = raw.related_data?.votes ?? [];
    if (votes.length === 0) {
      throw new Error(`Poll ${curated.pollId} returned no votes`);
    }
    const fractions = buildFractionEntries(votes, curated);

    const thesis: Thesis = {
      id: curated.id,
      topic: curated.topic,
      thesis: curated.thesis,
      pollId: raw.id,
      pollLabel: raw.label,
      pollDate: raw.field_poll_date,
      pollUrl: raw.abgeordnetenwatch_url,
      fractions,
    };
    theses.push(thesis);
    console.log(formatRow(thesis));
  }

  const dataset: Dataset = {
    ingestedAt: new Date().toISOString(),
    parliamentPeriod: PARLIAMENT_PERIOD,
    theses,
  };

  const here = path.dirname(fileURLToPath(import.meta.url));
  const outDir = path.resolve(here, "..", "public", "data");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "theses.json");
  await writeFile(outPath, JSON.stringify(dataset, null, 2) + "\n", "utf8");
  console.log(`\nWrote ${theses.length} theses to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
