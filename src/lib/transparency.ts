import type {
  FractionEntry,
  FraktionKey,
  IndividualVote,
  MdbDetail,
  Thesis,
} from "./types";

export function divergesFromFraction(
  vote: IndividualVote,
  fraction: FractionEntry,
): boolean {
  if (vote === "no_show" || vote === "abstain") return false;
  if (fraction.position === "split") return false;
  return vote !== fraction.position;
}

/**
 * Did the MdB vote the way the party's Wahlprogramm 2025 implied?
 * For broken-promise theses the manifesto position is `promisedPosition`;
 * otherwise it's the fraction's actual `position`. `split` is unknowable,
 * so we treat those theses as not-counted (returns null).
 */
export function mdbMatchesPromise(
  vote: IndividualVote,
  fraction: FractionEntry,
): boolean | null {
  if (vote === "no_show" || vote === "abstain") return null;
  const promised: FractionEntry["position"] =
    fraction.broken && fraction.promisedPosition
      ? fraction.promisedPosition
      : fraction.position;
  if (promised === "split") return null;
  return vote === promised;
}

export interface MdbStats {
  /** Theses with a clear party line (non-split) and a yes/no vote. */
  loyaltyDenominator: number;
  /** Of those, how many matched the fraction. */
  loyaltyMatches: number;
  partyLoyaltyPct: number;

  /** Theses where the manifesto stance is known and the MdB voted yes/no. */
  promiseDenominator: number;
  promiseMatches: number;
  promiseLoyaltyPct: number;

  /** Voted on (yes/no/abstain) vs. total theses. */
  attendance: number;
  totalTheses: number;
  noShowRate: number;

  dissents: Thesis[];
  /** Broken-promise theses where the MdB personally voted the promised way. */
  individualPromiseKeeps: Thesis[];
}

export function computeMdbStats(mdb: MdbDetail, theses: Thesis[]): MdbStats {
  let loyaltyDenominator = 0;
  let loyaltyMatches = 0;
  let promiseDenominator = 0;
  let promiseMatches = 0;
  let attended = 0;
  let totalWithVote = 0;
  const dissents: Thesis[] = [];
  const individualPromiseKeeps: Thesis[] = [];

  for (const t of theses) {
    const vote = mdb.votes[t.pollId];
    const fraction = t.fractions[mdb.party];
    if (!vote || !fraction) continue;
    totalWithVote += 1;
    if (vote !== "no_show") attended += 1;

    if (vote === "yes" || vote === "no") {
      if (fraction.position !== "split") {
        loyaltyDenominator += 1;
        if (vote === fraction.position) loyaltyMatches += 1;
        else dissents.push(t);
      }
      const promised =
        fraction.broken && fraction.promisedPosition
          ? fraction.promisedPosition
          : fraction.position;
      if (promised !== "split") {
        promiseDenominator += 1;
        if (vote === promised) promiseMatches += 1;
      }
      if (fraction.broken && fraction.promisedPosition === vote) {
        individualPromiseKeeps.push(t);
      }
    }
  }

  const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));

  return {
    loyaltyDenominator,
    loyaltyMatches,
    partyLoyaltyPct: pct(loyaltyMatches, loyaltyDenominator),
    promiseDenominator,
    promiseMatches,
    promiseLoyaltyPct: pct(promiseMatches, promiseDenominator),
    attendance: attended,
    totalTheses: totalWithVote,
    noShowRate:
      totalWithVote === 0 ? 0 : Math.round(((totalWithVote - attended) / totalWithVote) * 100),
    dissents,
    individualPromiseKeeps,
  };
}

export interface ThesisDissentBreakdown {
  withParty: number;
  dissented: number;
  abstained: number;
  noShow: number;
  dissenters: MdbDetail[];
}

export function computeFractionDissentByThesis(
  thesis: Thesis,
  mdbs: MdbDetail[],
  party: FraktionKey,
): ThesisDissentBreakdown {
  const fraction = thesis.fractions[party];
  const breakdown: ThesisDissentBreakdown = {
    withParty: 0,
    dissented: 0,
    abstained: 0,
    noShow: 0,
    dissenters: [],
  };
  if (!fraction) return breakdown;
  for (const m of mdbs) {
    if (m.party !== party) continue;
    const v = m.votes[thesis.pollId];
    if (!v) continue;
    if (v === "no_show") breakdown.noShow += 1;
    else if (v === "abstain") breakdown.abstained += 1;
    else if (fraction.position === "split") breakdown.withParty += 1;
    else if (v === fraction.position) breakdown.withParty += 1;
    else {
      breakdown.dissented += 1;
      breakdown.dissenters.push(m);
    }
  }
  return breakdown;
}

export interface RankedMdb {
  mdb: MdbDetail;
  stats: MdbStats;
}

export function rankMdbsByDissent(
  mdbs: MdbDetail[],
  theses: Thesis[],
  party: FraktionKey,
  limit = 5,
): RankedMdb[] {
  const ranked: RankedMdb[] = [];
  for (const m of mdbs) {
    if (m.party !== party) continue;
    const stats = computeMdbStats(m, theses);
    if (stats.dissents.length === 0) continue;
    ranked.push({ mdb: m, stats });
  }
  ranked.sort((a, b) => {
    const d = b.stats.dissents.length - a.stats.dissents.length;
    if (d !== 0) return d;
    return b.stats.partyLoyaltyPct - a.stats.partyLoyaltyPct;
  });
  return ranked.slice(0, limit);
}

export interface PartyAggregate {
  party: FraktionKey;
  mdbCount: number;
  brokenPromises: number;
  avgLoyaltyPct: number;
  avgPromisePct: number;
  totalDissents: number;
}

export function aggregatePartyStats(
  mdbs: MdbDetail[],
  theses: Thesis[],
): Record<FraktionKey, PartyAggregate> {
  const byParty = new Map<FraktionKey, MdbDetail[]>();
  for (const m of mdbs) {
    const arr = byParty.get(m.party) ?? [];
    arr.push(m);
    byParty.set(m.party, arr);
  }
  const out = {} as Record<FraktionKey, PartyAggregate>;
  for (const [party, list] of byParty) {
    let loyaltySum = 0;
    let promiseSum = 0;
    let totalDissents = 0;
    for (const m of list) {
      const s = computeMdbStats(m, theses);
      loyaltySum += s.partyLoyaltyPct;
      promiseSum += s.promiseLoyaltyPct;
      totalDissents += s.dissents.length;
    }
    const brokenPromises = theses.reduce(
      (acc, t) => acc + (t.fractions[party]?.broken ? 1 : 0),
      0,
    );
    out[party] = {
      party,
      mdbCount: list.length,
      brokenPromises,
      avgLoyaltyPct: Math.round(loyaltySum / list.length),
      avgPromisePct: Math.round(promiseSum / list.length),
      totalDissents,
    };
  }
  return out;
}
