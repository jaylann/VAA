import OpenAI from "openai";
import { pool } from "../../db/client";
import { hybridRetrieve } from "@/lib/retrieval";
import {
  buildPersonaSystemPrompt,
  buildVotesBlock,
  personaJsonSchema,
  type PersonaProfile,
} from "@/lib/persona";

const CHAT_MODEL = process.env.CHAT_MODEL ?? "gpt-5.4-mini";

let _openai: OpenAI | null = null;
function openai(): OpenAI {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _openai;
}

export type DebateEvent =
  | { type: "session"; sessionId: string }
  | {
      type: "moderator";
      phase: string;
      nextSpeakerId: number | null;
      focus: string;
      utterance: string;
    }
  | { type: "turn-start"; speakerId: number }
  | { type: "delta"; speakerId: number; text: string }
  | { type: "turn-end"; speakerId: number; citations: unknown[] }
  | { type: "done" }
  | { type: "error"; message: string };

export type DebateInput = {
  topic: string;
  mdbIds: number[];
  maxTurns: number;
};

interface TranscriptEntry {
  role: "moderator" | "mdb";
  speakerId: number | null;
  speakerName?: string;
  text: string;
}

const moderatorJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["phase", "next_speaker_id", "speaker_prompt", "moderator_utterance"],
  properties: {
    phase: { type: "string" },
    next_speaker_id: { type: ["integer", "string"] },
    speaker_prompt: { type: "string" },
    moderator_utterance: { type: "string" },
  },
} as const;

async function loadProfiles(mdbIds: number[]): Promise<Map<number, PersonaProfile>> {
  const map = new Map<number, PersonaProfile>();
  let rows: Array<{
    id: number;
    name: string;
    party: string;
    bundesland: string | null;
    wahlkreis_nr: number | null;
  }> = [];
  try {
    const res = await pool.query<{
      id: number;
      name: string;
      party: string;
      bundesland: string | null;
      wahlkreis_nr: number | null;
    }>(
      `SELECT id, name, party, bundesland, wahlkreis_nr FROM mdbs WHERE id = ANY($1::int[])`,
      [mdbIds],
    );
    rows = res.rows;
  } catch {
    return map;
  }
  for (const r of rows) {
    map.set(r.id, {
      id: r.id,
      name: r.name,
      party: r.party,
      bundesland: r.bundesland,
      wahlkreisNr: r.wahlkreis_nr,
    });
  }
  return map;
}

function moderatorSystemPrompt(participants: PersonaProfile[], maxTurns: number): string {
  const list = participants
    .map((p) => `- ${p.id}: ${p.name} (${p.party})`)
    .join("\n");
  return `Du bist die Moderation einer Bundestags-Diskussionsrunde. Du sprichst NICHT inhaltlich für eine Partei. Du strukturierst.

TEILNEHMER:
${list}

ABLAUF: Lass nach einem KURZEN Eröffnungsstatement je MdB sofort ins Kreuzfeuer übergehen — wechsle die Sprecher:innen Turn für Turn, lass sie aufeinander reagieren. Eine echte Diskussion, nicht aneinandergereihte Monologe. Erst am Schluss ein knappes Schlusswort.

In jedem Schritt gibst du AUSSCHLIESSLICH JSON zurück:
{ "phase": "...", "next_speaker_id": <mdb_id_zahl> | "end" | "moderator",
  "speaker_prompt": "Worauf soll der/die nächste Sprecher:in eingehen?",
  "moderator_utterance": "Optionaler eigener Satz, max. 2 Zeilen." }

REGELN:
- Verwende ausschließlich MdB-IDs aus der obigen Teilnehmerliste.
- Reihenfolge fair rotieren. Jede:n MdB mindestens einmal pro Phase aufrufen.
- Nach maximal ${maxTurns} MdB-Turns "end" setzen.
- Du erfindest keine Aussagen für MdBs.`;
}

function transcriptToText(transcript: TranscriptEntry[]): string {
  return transcript
    .map((t) => {
      if (t.role === "moderator") return `Moderation: ${t.text}`;
      return `${t.speakerName ?? `MdB ${t.speakerId}`}: ${t.text}`;
    })
    .join("\n\n");
}

async function runModeratorTurn(
  topic: string,
  participants: PersonaProfile[],
  transcript: TranscriptEntry[],
  maxTurns: number,
  turnIdx: number,
): Promise<{
  phase: string;
  next_speaker_id: number | "end" | "moderator";
  speaker_prompt: string;
  moderator_utterance: string;
}> {
  const sys = moderatorSystemPrompt(participants, maxTurns);
  const transcriptText = transcript.length
    ? transcriptToText(transcript)
    : "(Noch kein Beitrag.)";
  const userInput = `THEMA: ${topic}\n\nBISHERIGER VERLAUF (Turn ${turnIdx}/${maxTurns}):\n${transcriptText}\n\nPlane den nächsten Schritt.`;

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 30_000);
  let res;
  try {
    res = await openai().responses.create(
      {
        model: CHAT_MODEL,
        instructions: sys,
        input: userInput,
        temperature: 0.3,
        max_output_tokens: 250,
        text: {
          format: {
            type: "json_schema",
            name: "moderator_turn",
            schema: moderatorJsonSchema as unknown as Record<string, unknown>,
            strict: true,
          },
        },
      },
      { signal: abort.signal },
    );
  } finally {
    clearTimeout(timer);
  }

  const text = (res as { output_text?: string }).output_text ?? "{}";
  const parsed = JSON.parse(text) as {
    phase: string;
    next_speaker_id: number | string;
    speaker_prompt: string;
    moderator_utterance: string;
  };

  let nextId: number | "end" | "moderator";
  if (typeof parsed.next_speaker_id === "number") nextId = parsed.next_speaker_id;
  else if (parsed.next_speaker_id === "end" || parsed.next_speaker_id === "moderator")
    nextId = parsed.next_speaker_id;
  else {
    const asNum = Number(parsed.next_speaker_id);
    nextId = Number.isFinite(asNum) ? asNum : "end";
  }

  return {
    phase: parsed.phase,
    next_speaker_id: nextId,
    speaker_prompt: parsed.speaker_prompt,
    moderator_utterance: parsed.moderator_utterance,
  };
}

async function runSpeakerTurn(
  profile: PersonaProfile,
  topic: string,
  speakerPrompt: string,
  transcript: TranscriptEntry[],
  onDelta: (text: string) => void,
): Promise<{ answer: string; citations: unknown[]; rawChunks: unknown[]; voteCount: number }> {
  const lastTranscript = transcriptToText(transcript).slice(-600);
  const retrievalQuery = `${speakerPrompt}\n\n${lastTranscript}`;
  const [chunks, votes] = await Promise.all([
    hybridRetrieve(profile.id, retrievalQuery, { topK: 8 }),
    buildVotesBlock(profile.id),
  ]);

  const systemPrompt = buildPersonaSystemPrompt({
    profile,
    chunks,
    votes,
    mode: "debate",
    appendIdentityRecap: true,
  });

  const lastMdb = [...transcript].reverse().find((t) => t.role === "mdb");
  const reactionHint = lastMdb
    ? `\n\nDIE VORIGE POSITION VON ${lastMdb.speakerName ?? "deinem Gegenüber"}:\n"${lastMdb.text}"\n\nDu MUSST darauf direkt reagieren — entweder zustimmen mit Begründung, präzisieren, widersprechen, oder konkret aus deinen eigenen Quellen entgegenhalten. Sprich sie/ihn namentlich an (z. B. "Frau Weidel", "Herr Merz").`
    : "";
  const userInput = `THEMA DER DEBATTE: ${topic}\n\nMODERATIONSFRAGE AN DICH: ${speakerPrompt}${reactionHint}\n\nBISHERIGER VERLAUF:\n${transcriptToText(transcript) || "(Noch kein Beitrag.)"}\n\nGib jetzt deinen Beitrag (2–4 Sätze) im vorgeschriebenen JSON-Format. Kein generisches Eröffnungs-Boilerplate.`;

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 60_000);
  const stream = await openai().responses.create(
    {
      model: CHAT_MODEL,
      instructions: systemPrompt,
      input: userInput,
      temperature: 0.3,
      stream: true,
      max_output_tokens: 600,
      text: {
        format: {
          type: "json_schema",
          name: "persona_turn",
          schema: personaJsonSchema as unknown as Record<string, unknown>,
          strict: true,
        },
      },
    },
    { signal: abort.signal },
  );

  let full = "";
  let lastEmittedAnswer = "";
  try {
  for await (const event of stream) {
    const ev = event as { type?: string; delta?: string };
    if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") {
      full += ev.delta;
      const m = full.match(/"answer"\s*:\s*"((?:\\.|[^"\\])*)/);
      if (m) {
        const current = m[1].replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\\\/g, "\\");
        if (current.length > lastEmittedAnswer.length) {
          const newPart = current.slice(lastEmittedAnswer.length);
          if (newPart) onDelta(newPart);
          lastEmittedAnswer = current;
        }
      }
    }
  }
  } finally {
    clearTimeout(timer);
  }

  let parsed: { answer: string; citations: unknown[]; meta_response: string | null } = {
    answer: "",
    citations: [],
    meta_response: null,
  };
  try {
    parsed = JSON.parse(full);
  } catch {
    parsed = { answer: lastEmittedAnswer, citations: [], meta_response: null };
  }

  return {
    answer: parsed.answer ?? "",
    citations: parsed.citations ?? [],
    rawChunks: chunks,
    voteCount: votes.length,
  };
}

async function getOrCreateSession(input: DebateInput, sessionId?: string): Promise<string> {
  try {
    if (sessionId) {
      const { rows } = await pool.query<{ id: string }>(
        `SELECT id FROM debate_sessions WHERE id = $1`,
        [sessionId],
      );
      if (rows.length) return rows[0].id;
    }
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO debate_sessions (topic, mdb_ids, max_turns)
       VALUES ($1, $2::int[], $3)
       RETURNING id`,
      [input.topic, input.mdbIds, input.maxTurns],
    );
    return rows[0].id;
  } catch {
    return `ephemeral-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

async function persistTurn(
  sessionId: string,
  turnIdx: number,
  role: "moderator" | "mdb",
  speakerId: number | null,
  phase: string | null,
  content: string,
  citations: unknown,
): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO debate_turns (session_id, turn_idx, speaker_id, role, phase, content, citations)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       ON CONFLICT (session_id, turn_idx) DO NOTHING`,
      [sessionId, turnIdx, speakerId, role, phase, content, JSON.stringify(citations ?? null)],
    );
  } catch {
    // best-effort
  }
}

export async function orchestrateDebate(
  input: DebateInput,
  emit: (e: DebateEvent) => void,
  opts: { sessionId?: string } = {},
): Promise<void> {
  const maxTurns = Math.max(1, Math.min(8, input.maxTurns));
  try {
    const sessionId = await getOrCreateSession({ ...input, maxTurns }, opts.sessionId);
    emit({ type: "session", sessionId });

    const profiles = await loadProfiles(input.mdbIds);
    const participants = input.mdbIds
      .map((id) => profiles.get(id))
      .filter((p): p is PersonaProfile => Boolean(p));
    if (participants.length === 0) {
      emit({ type: "error", message: "no valid mdbs" });
      return;
    }

    const transcript: TranscriptEntry[] = [];
    let mdbTurnsTaken = 0;
    let turnIdx = 0;
    const HARD_LOOP_CAP = maxTurns * 3 + 4;
    let loopCount = 0;

    while (mdbTurnsTaken < maxTurns) {
      if (loopCount++ > HARD_LOOP_CAP) {
        emit({ type: "error", message: "loop cap exceeded" });
        emit({ type: "done" });
        return;
      }
      const mod = await runModeratorTurn(
        input.topic,
        participants,
        transcript,
        maxTurns,
        mdbTurnsTaken,
      );

      const nextSpeakerNum =
        typeof mod.next_speaker_id === "number" ? mod.next_speaker_id : null;

      emit({
        type: "moderator",
        phase: mod.phase,
        nextSpeakerId: nextSpeakerNum,
        focus: mod.speaker_prompt,
        utterance: mod.moderator_utterance,
      });
      const modContent = mod.moderator_utterance || `[${mod.phase}]`;
      transcript.push({ role: "moderator", speakerId: null, text: modContent });
      await persistTurn(sessionId, turnIdx, "moderator", null, mod.phase, modContent, {
        focus: mod.speaker_prompt,
        next_speaker_id: mod.next_speaker_id,
      });
      turnIdx += 1;

      if (mod.next_speaker_id === "end") {
        emit({ type: "done" });
        return;
      }
      if (mod.next_speaker_id === "moderator" || nextSpeakerNum === null) {
        continue;
      }
      const speaker = profiles.get(nextSpeakerNum);
      if (!speaker) continue;

      emit({ type: "turn-start", speakerId: speaker.id });
      const result = await runSpeakerTurn(
        speaker,
        input.topic,
        mod.speaker_prompt,
        transcript,
        (text) => emit({ type: "delta", speakerId: speaker.id, text }),
      );
      emit({ type: "turn-end", speakerId: speaker.id, citations: result.citations });

      transcript.push({
        role: "mdb",
        speakerId: speaker.id,
        speakerName: speaker.name,
        text: result.answer,
      });
      await persistTurn(
        sessionId,
        turnIdx,
        "mdb",
        speaker.id,
        mod.phase,
        result.answer,
        result.citations,
      );
      turnIdx += 1;
      mdbTurnsTaken += 1;
    }

    emit({ type: "done" });
  } catch (e) {
    emit({ type: "error", message: (e as Error).message });
  }
}
