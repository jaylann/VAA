import { dataset } from "@/data/theses";
import { mdbDataset } from "@/data/mdbs";
import { computeMdbStats } from "@/lib/transparency";
import { MdbSearch, type MdbRow } from "@/components/MdbSearch";

export const revalidate = 3600;

export default function MdbsIndexPage() {
  const allMdbs = Object.values(mdbDataset.mdbs);
  const rows: MdbRow[] = allMdbs
    .map((m) => {
      const s = computeMdbStats(m, dataset.theses);
      return {
        id: m.id,
        name: m.name,
        party: m.party,
        bundesland: m.bundesland,
        wahlkreisNr: m.wahlkreisNr,
        partyLoyaltyPct: s.partyLoyaltyPct,
        dissents: s.dissents.length,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  const bundeslaender = Array.from(
    new Set(rows.map((r) => r.bundesland).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, "de"));

  return (
    <section className="max-w-[1400px] w-full mx-auto px-5 sm:px-10 py-12 sm:py-20">
      <div className="flex flex-col gap-4 mb-12 max-w-[60ch]">
        <span className="kicker">Transparenz-Engine · MdB</span>
        <h1 className="display-1 leading-[0.95]">
          {rows.length}{" "}
          <em className="italic">Abgeordnete.</em>
        </h1>
        <p className="lede">
          Suche namentlich, filtere nach Fraktion oder Bundesland — und sieh,
          wer von der Fraktionslinie abweicht. Jedes Profil zeigt Reden,
          Abstimmungen, ein Persona-Chat.
        </p>
      </div>

      <MdbSearch rows={rows} bundeslaender={bundeslaender} />
    </section>
  );
}
