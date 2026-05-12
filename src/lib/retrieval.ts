import OpenAI from "openai";
import { pool, toVectorLiteral } from "../../db/client";
import type { Citation } from "./types";

const EMBEDDING_MODEL = "text-embedding-3-large";
const HYDE_MODEL = process.env.HYDE_MODEL ?? "gpt-5.4-mini";

let _openai: OpenAI | null = null;
function openai(): OpenAI {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _openai;
}

export async function embedQuery(text: string): Promise<number[]> {
  const res = await openai().embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });
  return res.data[0].embedding;
}

interface ChunkRow {
  speech_id: string;
  chunk_idx: number;
  text: string;
  protocol_id: string;
  date: string | null;
  pdf_url: string | null;
  agenda_title: string | null;
  similarity: number;
}

export async function retrieveChunks(
  mdbId: number,
  queryEmbedding: readonly number[],
  topK = 8,
): Promise<Citation[]> {
  const vec = toVectorLiteral(queryEmbedding);
  const { rows } = await pool.query<ChunkRow>(
    `SELECT c.speech_id,
            c.chunk_idx,
            c.text,
            s.protocol_id,
            p.date::text AS date,
            p.pdf_url,
            s.agenda_title,
            1 - (c.embedding <=> $1::vector) AS similarity
       FROM speech_chunks c
       JOIN speeches  s ON s.id = c.speech_id
       JOIN protocols p ON p.id = s.protocol_id
      WHERE c.mdb_id = $2
      ORDER BY c.embedding <=> $1::vector
      LIMIT $3`,
    [vec, mdbId, topK],
  );

  return rows.map((r) => ({
    speechId: r.speech_id,
    protocolId: r.protocol_id,
    chunkIdx: r.chunk_idx,
    date: r.date,
    agendaTitle: r.agenda_title,
    pdfUrl: r.pdf_url,
    excerpt: r.text,
  }));
}

export async function loadMdbContext(mdbId: number): Promise<{
  id: number;
  name: string;
  party: string;
  bundesland: string | null;
  wahlkreisNr: number | null;
} | null> {
  const { rows } = await pool.query<{
    id: number;
    name: string;
    party: string;
    bundesland: string | null;
    wahlkreis_nr: number | null;
  }>(
    `SELECT id, name, party, bundesland, wahlkreis_nr FROM mdbs WHERE id = $1`,
    [mdbId],
  );
  if (!rows.length) return null;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    party: r.party,
    bundesland: r.bundesland,
    wahlkreisNr: r.wahlkreis_nr,
  };
}

export type RetrievedChunk = Citation & { score?: number };

interface LexRow {
  speech_id: string;
  chunk_idx: number;
  text: string;
  protocol_id: string;
  date: string | null;
  pdf_url: string | null;
  agenda_title: string | null;
  rank: number;
}

export async function lexicalSearchChunks(
  mdbId: number,
  queryText: string,
  topK = 30,
): Promise<RetrievedChunk[]> {
  const q = queryText.trim();
  if (!q) return [];
  const { rows } = await pool.query<LexRow>(
    `SELECT c.speech_id,
            c.chunk_idx,
            c.text,
            s.protocol_id,
            p.date::text AS date,
            p.pdf_url,
            s.agenda_title,
            ts_rank_cd(c.tsv, websearch_to_tsquery('german', $2)) AS rank
       FROM speech_chunks c
       JOIN speeches  s ON s.id = c.speech_id
       JOIN protocols p ON p.id = s.protocol_id
      WHERE c.mdb_id = $1
        AND c.tsv @@ websearch_to_tsquery('german', $2)
      ORDER BY rank DESC
      LIMIT $3`,
    [mdbId, q, topK],
  );
  return rows.map((r) => ({
    speechId: r.speech_id,
    protocolId: r.protocol_id,
    chunkIdx: r.chunk_idx,
    date: r.date,
    agendaTitle: r.agenda_title,
    pdfUrl: r.pdf_url,
    excerpt: r.text,
    score: r.rank,
  }));
}

export async function hydeDraft(query: string): Promise<string> {
  if (process.env.HYDE === "0" || !process.env.OPENAI_API_KEY) return query;
  // Cap input length to bound prompt size.
  const safeQuery = query.length > 2000 ? query.slice(0, 2000) : query;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 30_000);
  try {
    const prompt = `Schreibe einen kurzen, plausiblen Absatz (max 100 Wörter) einer deutschen Bundestagsrede, der die folgende Frage inhaltlich beantworten würde. Reine Plausibilität, keine echten Fakten:\n\nFRAGE: ${safeQuery}\n\nABSATZ:`;
    const res = await openai().responses.create(
      {
        model: HYDE_MODEL,
        input: prompt,
        max_output_tokens: 250,
        temperature: 0.3,
      },
      { signal: abort.signal },
    );
    const text = (res as { output_text?: string }).output_text;
    if (typeof text === "string" && text.trim().length > 0) return text;
    return query;
  } catch {
    return query;
  } finally {
    clearTimeout(timer);
  }
}

function chunkKey(c: RetrievedChunk): string {
  return `${c.speechId}:${c.chunkIdx}`;
}

export async function hybridRetrieve(
  mdbId: number,
  query: string,
  opts: { topK?: number; alpha?: number } = {},
): Promise<RetrievedChunk[]> {
  const topK = opts.topK ?? 8;
  const alpha = opts.alpha ?? 0.6;
  const k = 60;

  const expanded = await hydeDraft(query);
  const embedInput = expanded === query ? query : `${query}\n\n${expanded}`;

  let vecResults: RetrievedChunk[] = [];
  let lexResults: RetrievedChunk[] = [];
  try {
    const embedding = await embedQuery(embedInput);
    const [vec, lex] = await Promise.all([
      retrieveChunks(mdbId, embedding, 30),
      lexicalSearchChunks(mdbId, query, 30),
    ]);
    vecResults = vec as RetrievedChunk[];
    lexResults = lex;
  } catch {
    try {
      lexResults = await lexicalSearchChunks(mdbId, query, 30);
    } catch {
      lexResults = [];
    }
  }

  if (vecResults.length === 0 && lexResults.length === 0) return [];

  const vecRank = new Map<string, number>();
  vecResults.forEach((c, i) => vecRank.set(chunkKey(c), i + 1));
  const lexRank = new Map<string, number>();
  lexResults.forEach((c, i) => lexRank.set(chunkKey(c), i + 1));

  const byKey = new Map<string, RetrievedChunk>();
  for (const c of vecResults) byKey.set(chunkKey(c), c);
  for (const c of lexResults) if (!byKey.has(chunkKey(c))) byKey.set(chunkKey(c), c);

  const scored: RetrievedChunk[] = [];
  for (const [key, c] of byKey) {
    const rv = vecRank.get(key);
    const rl = lexRank.get(key);
    const sv = rv ? alpha * (1 / (k + rv)) : 0;
    const sl = rl ? (1 - alpha) * (1 / (k + rl)) : 0;
    scored.push({ ...c, score: sv + sl });
  }
  scored.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  return scored.slice(0, topK);
}
