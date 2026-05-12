interface Props {
  phase?: string;
  utterance: string;
}

export function ModeratorBubble({ phase, utterance }: Props) {
  return (
    <div className="w-full flex flex-col items-center text-center py-6">
      <div className="w-full max-w-xl flex items-center gap-3 mb-3">
        <span className="flex-1 h-px bg-[color:var(--color-hairline)]/30" />
        <span className="kicker">
          Moderation{phase ? ` · ${phase}` : ""}
        </span>
        <span className="flex-1 h-px bg-[color:var(--color-hairline)]/30" />
      </div>
      <p className="serif italic text-[17px] md:text-[19px] leading-snug max-w-2xl text-[color:var(--color-ink)]">
        {utterance}
      </p>
      <div className="w-full max-w-xl mt-4 h-px bg-[color:var(--color-hairline)]/30" />
    </div>
  );
}

export default ModeratorBubble;
