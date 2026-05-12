import type { FractionEntry, MdbDetail, Thesis } from "./types";
import { PARTIES } from "./parties";

const positionDe = { yes: "Ja", no: "Nein", split: "uneinig" } as const;

/**
 * Compose a mailto: link asking an MdB to justify a Wahlbruch (or any
 * thesis the user wants to challenge). If the MdB has no public email,
 * returns a webform fallback URL instead. The caller can use the returned
 * string directly as an `<a href>` — both `mailto:` and `https://`
 * are valid hrefs.
 */
export function buildMailto(
  mdb: MdbDetail,
  thesis: Thesis,
  fraction: FractionEntry,
): string {
  const partyShort = PARTIES[mdb.party].short;
  const subject = `Ihre Stimme zu „${thesis.pollLabel}" — Erklärung erbeten`;

  const promiseLine = fraction.platformQuote
    ? `Im Wahlprogramm 2025 hat ${partyShort} geschrieben:\n„${fraction.platformQuote}"\n(${fraction.platformSource ?? "Wahlprogramm 2025"})`
    : `Ihre Fraktion hat sich im Wahlprogramm 2025 zu diesem Thema positioniert.`;

  const voteLine = `Am ${thesis.pollDate} hat die Fraktion ${partyShort} mit „${positionDe[fraction.position]}" gestimmt (Bundestag, ${thesis.pollLabel}).`;

  const askLine = fraction.broken
    ? `Diese Abstimmung weicht von Ihrem Wahlversprechen ab. Können Sie mir als Ihr*e Wähler*in erläutern, weshalb Sie persönlich so abgestimmt haben?`
    : `Können Sie mir kurz darlegen, welche Erwägungen Sie zu Ihrer Stimme bewogen haben?`;

  const body = [
    `Sehr geehrte*r ${mdb.name},`,
    "",
    promiseLine,
    "",
    voteLine,
    "",
    askLine,
    "",
    `Quelle: ${thesis.pollUrl}`,
    "",
    `Mit freundlichen Grüßen`,
  ].join("\n");

  if (mdb.email) {
    return `mailto:${mdb.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  return mdb.webformUrl ?? mdb.awUrl;
}
