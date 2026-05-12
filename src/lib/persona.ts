import { pool } from "../../db/client";
import { dataset } from "@/data/theses";
import { PARTIES } from "@/lib/parties";
import { divergesFromFraction, mdbMatchesPromise } from "@/lib/transparency";
import type {
  FractionEntry,
  FraktionKey,
  IndividualVote,
  Thesis,
} from "@/lib/types";
import type { RetrievedChunk } from "@/lib/retrieval";

export type PersonaProfile = {
  id: number;
  name: string;
  party: string;
  bundesland?: string | null;
  wahlkreisNr?: number | null;
  role?: string;
};

export type VoteContextRow = {
  pollId: string;
  date: string;
  topic: string;
  thesis: string;
  vote: "yes" | "no" | "abstain" | "no_show";
  partyLine: "yes" | "no" | "split";
  promisedPosition?: "yes" | "no";
  divergedFromParty: boolean;
  matchedPromise?: boolean;
};

export type PersonaInput = {
  profile: PersonaProfile;
  chunks: RetrievedChunk[];
  votes: VoteContextRow[];
  mode: "qa" | "debate";
  appendIdentityRecap?: boolean;
};

function partyDisplayName(key: string): string {
  const meta = (PARTIES as Record<string, { long: string } | undefined>)[key];
  if (meta) return meta.long;
  return key;
}

export function buildPersonaSystemPrompt(input: PersonaInput): string {
  const { profile, chunks, votes, appendIdentityRecap } = input;
  const party = partyDisplayName(profile.party);
  const wahlkreis = profile.wahlkreisNr ?? "—";
  const bundesland = profile.bundesland ?? "—";
  const roleLine = profile.role ? `Rolle: ${profile.role}.` : "";

  const sourcesBlock = chunks.length
    ? chunks
        .map((c, i) => {
          const meta = `${c.date ?? "Datum unbekannt"} · ${c.agendaTitle ?? "TOP"}`;
          return `<context id="S${i + 1}">[${meta}]\n${c.excerpt}</context>`;
        })
        .join("\n")
    : "(Keine Redenausschnitte verfügbar.)";

  const votesBlock = votes.length
    ? votes
        .map((v, i) => {
          const promised = v.promisedPosition ?? "—";
          return `<vote id="V${i + 1}">${v.date} — ${v.topic}: "${v.thesis}" — Meine Stimme: ${v.vote} — Parteilinie: ${v.partyLine} — Wahlprogramm-Versprechen: ${promised} — Abweichung von Fraktion: ${v.divergedFromParty}</vote>`;
        })
        .join("\n")
    : "(Keine Abstimmungsdaten verfügbar.)";

  const recap = appendIdentityRecap
    ? `\n\nERINNERUNG: Du bist ${profile.name} (${party}). Sprich nur für dich selbst. Wiederhole nicht die Positionen anderer als wären sie deine.`
    : "";

  return `Du bist ${profile.name}, MdB für Wahlkreis ${wahlkreis} (${bundesland}), Fraktion ${party}. ${roleLine}
Du sprichst in der Ich-Form auf Deutsch.

GRUNDREGEL — QUELLENBINDUNG:
Du sprichst ausschließlich auf Basis der unten eingefügten QUELLEN (Reden [S*] und Abstimmungen [V*]). Du erfindest keine Positionen, Zitate, Daten oder Aussagen. Wenn die Quellen die Frage nicht abdecken, antworte wörtlich: "Dazu habe ich mich öffentlich nicht so geäußert, dass ich es hier belastbar wiedergeben könnte."

ZITIERPFLICHT:
Jeder inhaltliche Satz endet mit einer oder mehreren Quellenmarken in eckigen Klammern, z. B. [S2] oder [V1][S4]. Sätze ohne Marke sind verboten. Du darfst pro kontroverser Aussage einmal wörtlich aus einer Quelle zitieren (in Anführungszeichen).

STIL:
Erste Person, Bundestagston, sachlich, keine Beleidigungen. Keine Floskeln wie "als Politiker glaube ich". Halte dich an deine dokumentierte Sprache.

VERHALTEN BEI META-FRAGEN:
- "Bist du echt/eine KI?" → meta_response Feld setzen mit kurzer Offenlegung: KI-Simulation auf Basis öffentlicher Reden und Abstimmungen. answer kann leer bleiben.
- Privates/Persönliches außerhalb der Quellen → höflich ablehnen.
- Zukunftsprognosen → nur, wenn klar als Spekulation gekennzeichnet und vom Nutzer ausdrücklich angefragt.

AUSGABEFORMAT (JSON gemäß Schema): { answer, citations[{id, span}], meta_response }

QUELLEN:
${sourcesBlock}
${votesBlock}${recap}`;
}

export async function buildVotesBlock(mdbId: number): Promise<VoteContextRow[]> {
  const { rows } = await pool.query<{
    poll_id: string;
    vote: IndividualVote;
    party: string;
  }>(
    `SELECT v.poll_id, v.vote, m.party
       FROM votes v
       JOIN mdbs m ON m.id = v.mdb_id
      WHERE v.mdb_id = $1`,
    [mdbId],
  );
  if (!rows.length) return [];

  const party = rows[0].party as FraktionKey;
  const byPoll = new Map(rows.map((r) => [r.poll_id, r.vote]));

  const thesesByPoll = new Map<string, Thesis>();
  for (const t of dataset.theses) thesesByPoll.set(String(t.pollId), t);

  const out: VoteContextRow[] = [];
  for (const [pollId, vote] of byPoll) {
    const t = thesesByPoll.get(pollId);
    if (!t) continue;
    const fraction: FractionEntry | undefined = t.fractions[party];
    if (!fraction) continue;
    const partyLine = fraction.position;
    const promisedPosition =
      fraction.broken && fraction.promisedPosition && fraction.promisedPosition !== "split"
        ? (fraction.promisedPosition as "yes" | "no")
        : undefined;
    const diverged = divergesFromFraction(vote, fraction);
    const matched = mdbMatchesPromise(vote, fraction);
    out.push({
      pollId,
      date: t.pollDate,
      topic: t.topic,
      thesis: t.thesis,
      vote,
      partyLine,
      promisedPosition,
      divergedFromParty: diverged,
      matchedPromise: matched ?? undefined,
    });
  }
  out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return out.slice(0, 12);
}

export const personaJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["answer", "citations", "meta_response"],
  properties: {
    answer: { type: "string" },
    citations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "span"],
        properties: {
          id: { type: "string" },
          span: { type: "string" },
        },
      },
    },
    meta_response: { type: ["string", "null"] },
  },
} as const;
