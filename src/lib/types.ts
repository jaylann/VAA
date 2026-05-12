// Shared type contract for the VAA Honesty Layer dataset.
// Subagent A (data ingestion) emits `public/data/theses.json` conforming to `Dataset`.
// Subagent B (UI) consumes via `src/data/theses.ts`.

export type FraktionKey = "cdu_csu" | "spd" | "afd" | "gruene" | "linke";

export type FraktionPosition = "yes" | "no" | "split";

export type UserAnswer = "agree" | "neutral" | "disagree" | "skip";

export type Topic =
  | "Migration"
  | "Soziales"
  | "Klima & Energie"
  | "Außen & Verteidigung"
  | "Digitales"
  | "Wirtschaft & Steuern"
  | "Bürgerrechte"
  | "Bildung";

export interface VoteTally {
  yes: number;
  no: number;
  abstain: number;
  no_show: number;
}

export interface FractionEntry {
  position: FraktionPosition;
  tally: VoteTally;
  /** Single sentence from the party's 2025 Wahlprogramm. */
  platformQuote: string | null;
  /** Citation like "CDU Wahlprogramm 2025, S. 42". */
  platformSource: string | null;
  /** True if the platform quote contradicts the actual vote position. */
  broken: boolean;
  /** Position the Wahlprogramm implied — set iff broken === true. */
  promisedPosition?: FraktionPosition;
}

export type IndividualVote = "yes" | "no" | "abstain" | "no_show";

export interface MdbDetail {
  id: number;
  name: string;
  party: FraktionKey;
  /** null for pure Listenmandate. */
  wahlkreisNr: number | null;
  bundesland: string;
  photoUrl: string | null;
  awUrl: string;
  /** Public email if disclosed by abgeordnetenwatch. */
  email: string | null;
  /** Fallback contact page when email is unavailable. */
  webformUrl: string | null;
  /** Per-pollId individual vote. */
  votes: Record<number, IndividualVote>;
}

export interface WahlkreisIndex {
  nr: number;
  name: string;
  bundesland: string;
  direktMdbId: number | null;
  listenMdbIds: number[];
}

export interface MdbDataset {
  wahlkreise: Record<number, WahlkreisIndex>;
  mdbs: Record<number, MdbDetail>;
  plzToWk: Record<string, number[]>;
}

export interface Thesis {
  id: string;
  topic: Topic;
  /** User-facing thesis statement; agreement = a "Ja"-vote in parliament. */
  thesis: string;
  pollId: number;
  pollLabel: string;
  pollDate: string;
  pollUrl: string;
  fractions: Record<FraktionKey, FractionEntry>;
}

export interface Dataset {
  ingestedAt: string;
  parliamentPeriod: number;
  theses: Thesis[];
}

// ---------------------------------------------------------------------------
// Chat / speech-retrieval contract
// ---------------------------------------------------------------------------

export interface Citation {
  speechId: string;
  protocolId: string;
  chunkIdx: number;
  date: string | null;
  agendaTitle: string | null;
  pdfUrl: string | null;
  excerpt: string;
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
  citations?: Citation[];
}
