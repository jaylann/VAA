import type { FraktionKey } from "./types";

export interface PartyMeta {
  key: FraktionKey;
  short: string;
  long: string;
  /** Brand color used in vertical accent bars on result rows. */
  color: string;
  /** Foreground for color chips when needed. */
  fg: string;
  /** Display order in the Bundestag (CDU/CSU largest, then AfD, etc.). */
  order: number;
  seats: number;
}

export const PARTIES: Record<FraktionKey, PartyMeta> = {
  cdu_csu: {
    key: "cdu_csu",
    short: "CDU/CSU",
    long: "CDU/CSU-Fraktion",
    color: "#111111",
    fg: "#FFFFFF",
    order: 1,
    seats: 208,
  },
  afd: {
    key: "afd",
    short: "AfD",
    long: "AfD-Fraktion",
    color: "#0089CE",
    fg: "#FFFFFF",
    order: 2,
    seats: 152,
  },
  spd: {
    key: "spd",
    short: "SPD",
    long: "SPD-Fraktion",
    color: "#E3000F",
    fg: "#FFFFFF",
    order: 3,
    seats: 120,
  },
  gruene: {
    key: "gruene",
    short: "Grüne",
    long: "Bündnis 90/Die Grünen",
    color: "#1FA12C",
    fg: "#FFFFFF",
    order: 4,
    seats: 85,
  },
  linke: {
    key: "linke",
    short: "Linke",
    long: "Die Linke",
    color: "#B53075",
    fg: "#FFFFFF",
    order: 5,
    seats: 64,
  },
};

export const PARTY_ORDER: FraktionKey[] = (
  Object.values(PARTIES) as PartyMeta[]
)
  .sort((a, b) => a.order - b.order)
  .map((p) => p.key);
