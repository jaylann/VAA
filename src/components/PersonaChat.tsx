"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AgentDisclaimer } from "./AgentDisclaimer";
import {
  CitationFootnote,
  type CitationPayload,
} from "./CitationFootnote";
import { SpeechCard } from "./SpeechCard";
import type { Citation, FraktionKey } from "@/lib/types";

interface Props {
  mdbId: number;
  mdbName: string;
  mdbParty: FraktionKey;
}

type CitationCatalog = Record<string, CitationPayload>;

interface Turn {
  role: "user" | "assistant";
  content: string;
  catalog?: CitationCatalog;
  /** Stable ordering of citation ids in the order they first appear in the answer. */
  order?: string[];
  empty?: boolean;
  done?: boolean;
}

const TOKEN_RE = /\[([SV]\d+)\]/g;

function isSpeechPayload(p: CitationPayload): p is Citation {
  return (p as Citation).excerpt !== undefined;
}

export function PersonaChat({ mdbId, mdbName }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingKey, setMissingKey] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [turns]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;

    const history: Turn[] = [
      ...turns,
      { role: "user", content: text },
      { role: "assistant", content: "", catalog: {}, order: [] },
    ];
    setTurns(history);
    setInput("");
    setStreaming(true);
    setError(null);
    setMissingKey(false);

    try {
      const res = await fetch(`/api/chat/${mdbId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history
            .slice(0, -1)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (res.status === 503) {
        setMissingKey(true);
        setTurns((c) => c.slice(0, -1));
        return;
      }
      if (!res.ok || !res.body) {
        throw new Error(`Server ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const ev of events) handleEvent(ev);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStreaming(false);
      setTurns((c) => {
        const last = c[c.length - 1];
        if (!last || last.role !== "assistant") return c;
        const updated = [...c];
        updated[updated.length - 1] = { ...last, done: true };
        return updated;
      });
    }
  }

  function handleEvent(raw: string) {
    let eventName = "message";
    let data = "";
    for (const line of raw.split("\n")) {
      if (line.startsWith("event: ")) eventName = line.slice(7);
      else if (line.startsWith("data: ")) data += line.slice(6);
    }
    if (!data) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }

    setTurns((curr) => {
      const last = curr[curr.length - 1];
      if (!last || last.role !== "assistant") return curr;
      const updated = [...curr];

      if (eventName === "delta") {
        const text =
          typeof parsed === "string"
            ? parsed
            : (parsed as { text?: string }).text ?? "";
        const content = last.content + text;
        const order = computeOrder(content);
        updated[updated.length - 1] = { ...last, content, order };
      } else if (eventName === "citations") {
        const body = parsed as
          | { catalog?: CitationCatalog }
          | CitationCatalog
          | Citation[];
        let catalog: CitationCatalog = {};
        if (Array.isArray(body)) {
          body.forEach((c, i) => {
            catalog[`S${i + 1}`] = c;
          });
        } else if ((body as { catalog?: CitationCatalog }).catalog) {
          catalog = (body as { catalog: CitationCatalog }).catalog;
        } else {
          catalog = body as CitationCatalog;
        }
        const empty = Object.keys(catalog).length === 0;
        updated[updated.length - 1] = {
          ...last,
          catalog: { ...(last.catalog ?? {}), ...catalog },
          empty: empty && !last.content.match(TOKEN_RE),
        };
      } else if (eventName === "error") {
        setError(
          (parsed as { message?: string }).message ?? "Stream-Fehler",
        );
      }
      return updated;
    });
  }

  function onTextareaKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      send();
    }
  }

  const suggestions = [
    `Wie haben Sie zum Bürgergeld abgestimmt?`,
    `Was sagen Sie zur Migrationspolitik?`,
    `Welche Position vertreten Sie beim Klimaschutz?`,
  ];

  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="serif text-2xl">Chat mit {mdbName}</h2>
        <span className="kicker text-[color:var(--color-ink-soft)]">
          Reden + Abstimmungen · Persona
        </span>
      </header>

      <AgentDisclaimer mdbName={mdbName} />

      {missingKey && (
        <div
          className="mono text-[11px] leading-relaxed px-4 py-3 border"
          style={{
            borderColor: "color-mix(in oklab, var(--color-alarm) 50%, transparent)",
            background:
              "color-mix(in oklab, var(--color-alarm) 8%, transparent)",
          }}
        >
          Der Chat-Dienst ist derzeit nicht verfügbar. Bitte später erneut versuchen.
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex flex-col gap-5 max-h-[560px] overflow-y-auto px-1 py-2"
      >
        {turns.length === 0 && (
          <div className="flex flex-col gap-2">
            <p className="kicker">Beispielfragen</p>
            <div className="flex flex-col gap-1">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setInput(s)}
                  className="text-left text-[14px] serif italic opacity-80 hover:opacity-100 hover:text-[color:var(--color-alarm)]"
                >
                  → {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((m, i) => (
          <ChatBubble
            key={i}
            turn={m}
            streaming={streaming && i === turns.length - 1}
          />
        ))}
      </div>

      {error && (
        <p className="mono text-[11px] text-[color:var(--color-alarm)]">
          ! {error}
        </p>
      )}

      <form onSubmit={send} className="flex flex-col gap-2">
        <textarea
          ref={taRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onTextareaKey}
          placeholder={`Frag ${mdbName} …`}
          disabled={streaming}
          rows={3}
          className="w-full px-4 py-3 border bg-transparent text-[15px] leading-relaxed serif resize-none focus:outline-none focus:border-[color:var(--color-alarm)]"
          style={{ borderColor: "var(--color-hairline)" }}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
            Cmd/Ctrl + Enter zum Senden
          </span>
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            className="mono text-[11px] uppercase tracking-wider px-5 py-2 border-2 border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-[color:var(--color-paper)] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[color:var(--color-alarm)] hover:border-[color:var(--color-alarm)] transition-colors"
          >
            {streaming ? "Antwortet…" : "Senden"}
          </button>
        </div>
      </form>
    </section>
  );
}

function computeOrder(content: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(content)) !== null) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      out.push(m[1]);
    }
  }
  return out;
}

function ChatBubble({
  turn,
  streaming,
}: {
  turn: Turn;
  streaming: boolean;
}) {
  const isUser = turn.role === "user";
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] px-4 py-3 bg-[color:var(--color-paper-2)] border border-[color:var(--color-hairline)]/30 rounded-sm text-[15px] leading-relaxed whitespace-pre-wrap">
          {turn.content}
        </div>
      </div>
    );
  }

  const catalog = turn.catalog ?? {};
  const order = turn.order ?? [];
  const indexById = new Map<string, number>();
  order.forEach((id, i) => indexById.set(id, i + 1));

  return (
    <div className="flex flex-col gap-2 items-start max-w-[92%]">
      <div className="w-full px-4 py-3 bg-[color:var(--color-paper)] border border-[color:var(--color-hairline)]/30 rounded-sm text-[15px] leading-relaxed serif">
        {turn.content ? (
          <InlineWithCitations
            content={turn.content}
            catalog={catalog}
            indexById={indexById}
          />
        ) : streaming ? (
          <TypingDots />
        ) : (
          <span className="opacity-50">…</span>
        )}
        {streaming && turn.content && (
          <span
            aria-hidden="true"
            className="inline-block w-[2px] h-[1em] bg-[color:var(--color-ink)] ml-0.5 align-middle animate-pulse"
          />
        )}
      </div>

      {turn.empty && turn.done && (
        <p className="kicker text-[10px] text-[color:var(--color-ink-soft)] max-w-prose">
          Diese MdB wurde noch nicht eingebettet — Antwort basiert nur auf
          Abstimmungen.
        </p>
      )}

      {order.length > 0 && (
        <details className="w-full">
          <summary className="kicker cursor-pointer hover:text-[color:var(--color-ink)]">
            Quellen · {order.length}
          </summary>
          <div className="flex flex-col gap-2 mt-3">
            {order.map((id, i) => {
              const payload = catalog[id];
              if (!payload) return null;
              if (isSpeechPayload(payload)) {
                return (
                  <SpeechCard
                    key={id}
                    citation={payload}
                    index={i + 1}
                  />
                );
              }
              return (
                <div
                  key={id}
                  className="border px-4 py-3 text-[13px] leading-relaxed"
                  style={{ borderColor: "var(--color-hairline)" }}
                >
                  <div className="kicker mb-1">
                    [{i + 1}] Abstimmung
                    {payload.pollDate ? ` · ${payload.pollDate}` : ""}
                  </div>
                  <div className="serif text-[15px] leading-snug">
                    {payload.pollLabel}
                  </div>
                  {payload.thesis && (
                    <p className="mt-2 opacity-80">{payload.thesis}</p>
                  )}
                  {payload.position && (
                    <div className="mono text-[11px] mt-2">
                      Stimme: <strong>{payload.position}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}

function InlineWithCitations({
  content,
  catalog,
  indexById,
}: {
  content: string;
  catalog: CitationCatalog;
  indexById: Map<string, number>;
}) {
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(content)) !== null) {
    const id = match[1];
    const start = match.index;
    if (start > lastIdx) nodes.push(content.slice(lastIdx, start));
    const idx = indexById.get(id) ?? indexById.size + 1;
    const payload = catalog[id];
    if (payload) {
      nodes.push(
        <CitationFootnote
          key={`${start}-${id}`}
          id={id}
          index={idx}
          payload={payload}
        />,
      );
    } else {
      nodes.push(
        <sup key={`${start}-${id}`} className="footnote-sup">
          [{idx}]
        </sup>,
      );
    }
    lastIdx = start + match[0].length;
  }
  if (lastIdx < content.length) nodes.push(content.slice(lastIdx));
  return (
    <>
      {nodes.map((n, i) => (
        <Fragment key={i}>{n}</Fragment>
      ))}
    </>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 opacity-60">
      <span
        className="inline-block w-1.5 h-1.5 rounded-full bg-[color:var(--color-ink)] animate-bounce"
        style={{ animationDelay: "0ms" }}
      />
      <span
        className="inline-block w-1.5 h-1.5 rounded-full bg-[color:var(--color-ink)] animate-bounce"
        style={{ animationDelay: "120ms" }}
      />
      <span
        className="inline-block w-1.5 h-1.5 rounded-full bg-[color:var(--color-ink)] animate-bounce"
        style={{ animationDelay: "240ms" }}
      />
    </span>
  );
}

export default PersonaChat;
