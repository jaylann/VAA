"use client";

import { useEffect, useState } from "react";
import { NarrativeBlock } from "./NarrativeBlock";
import type { CitationPayload } from "./CitationFootnote";

interface NarrativeResponse {
  body_md?: string;
  paragraphs?: string[];
  citations?: { id: string; span: string }[] | Record<string, CitationPayload>;
  model?: string;
  built_at?: string;
}

interface Props {
  mdbId: number;
}

function splitParagraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function normalizeCitations(
  raw: NarrativeResponse["citations"],
): Record<string, CitationPayload> | undefined {
  if (!raw) return undefined;
  if (Array.isArray(raw)) {
    // Plain {id, span} array — no rich payload available, return undefined.
    return undefined;
  }
  return raw;
}

export function MdbNarrativeTab({ mdbId }: Props) {
  const [data, setData] = useState<NarrativeResponse | null>(null);
  const [status, setStatus] = useState<"loading" | "missing" | "ready" | "generating" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);
  const [missingKey, setMissingKey] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/narrative/${mdbId}`, {
          cache: "no-store",
        });
        if (cancelled) return;
        if (res.status === 404) {
          setStatus("missing");
          return;
        }
        if (!res.ok) {
          setStatus("error");
          setError(`Server ${res.status}`);
          return;
        }
        const body = (await res.json()) as NarrativeResponse;
        setData(body);
        setStatus("ready");
      } catch (e) {
        if (cancelled) return;
        setStatus("error");
        setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mdbId]);

  async function generate() {
    setStatus("generating");
    setError(null);
    setMissingKey(false);
    try {
      const res = await fetch(`/api/narrative/${mdbId}`, { method: "POST" });
      if (res.status === 503) {
        setMissingKey(true);
        setStatus("missing");
        return;
      }
      if (!res.ok) {
        setStatus("error");
        setError(`Server ${res.status}`);
        return;
      }
      const body = (await res.json()) as NarrativeResponse;
      setData(body);
      setStatus("ready");
    } catch (e) {
      setStatus("error");
      setError((e as Error).message);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex flex-col gap-3 max-w-prose">
        <div className="h-5 w-2/3 shimmer rounded-sm" />
        <div className="h-5 w-full shimmer rounded-sm" />
        <div className="h-5 w-5/6 shimmer rounded-sm" />
        <div className="h-5 w-3/4 shimmer rounded-sm" />
      </div>
    );
  }

  if (status === "missing" || status === "generating") {
    return (
      <div className="flex flex-col gap-4 max-w-prose">
        <p className="kicker">Profil-Text noch nicht generiert</p>
        <p className="serif text-lg leading-relaxed">
          Der redaktionelle Profil-Text wird beim ersten Aufruf erzeugt.
        </p>
        {missingKey && (
          <p className="mono text-[11px] text-[color:var(--color-alarm)]">
            Der Server-Schlüssel für die Profilgenerierung fehlt. Bitte später erneut versuchen.
          </p>
        )}
        <button
          type="button"
          onClick={generate}
          disabled={status === "generating"}
          className="self-start mono text-[12px] uppercase tracking-wider px-5 py-3 border-2 border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-[color:var(--color-paper)] hover:bg-[color:var(--color-alarm)] hover:border-[color:var(--color-alarm)] disabled:opacity-30 transition-colors"
        >
          {status === "generating" ? "Wird generiert…" : "Profil generieren ↗"}
        </button>
      </div>
    );
  }

  if (status === "error") {
    return (
      <p className="mono text-[11px] text-[color:var(--color-alarm)]">
        ! {error ?? "Unbekannter Fehler"}
      </p>
    );
  }

  if (!data) return null;
  const paragraphs =
    data.paragraphs ?? (data.body_md ? splitParagraphs(data.body_md) : []);
  if (paragraphs.length === 0) {
    return (
      <p className="kicker text-[color:var(--color-ink-soft)]">
        Kein Profil-Text vorhanden.
      </p>
    );
  }
  const citations = normalizeCitations(data.citations);
  return <NarrativeBlock paragraphs={paragraphs} citations={citations} />;
}

export default MdbNarrativeTab;
