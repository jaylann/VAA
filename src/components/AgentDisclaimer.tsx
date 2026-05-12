export function AgentDisclaimer({ mdbName }: { mdbName: string }) {
  return (
    <aside
      className="mono text-[11px] leading-relaxed px-4 py-3 border"
      style={{
        borderColor: "color-mix(in oklab, var(--color-alarm) 50%, transparent)",
        background:
          "color-mix(in oklab, var(--color-alarm) 8%, transparent)",
        color: "var(--color-ink)",
      }}
    >
      <strong className="uppercase tracking-wider">Hinweis.</strong> Diese
      Antworten basieren ausschließlich auf öffentlichen Plenarreden und
      Abstimmungsdaten und sind eine maschinelle Analyse, <em>keine</em>{" "}
      Aussage von {mdbName}. Zitate immer am Originalprotokoll prüfen.
    </aside>
  );
}
