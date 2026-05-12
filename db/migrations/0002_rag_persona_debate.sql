CREATE EXTENSION IF NOT EXISTS pgcrypto;

ALTER TABLE speech_chunks ADD COLUMN IF NOT EXISTS tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('german', text)) STORED;
CREATE INDEX IF NOT EXISTS speech_chunks_tsv_idx ON speech_chunks USING GIN (tsv);

CREATE TABLE IF NOT EXISTS mdb_narratives (
  mdb_id      INTEGER PRIMARY KEY REFERENCES mdbs(id) ON DELETE CASCADE,
  body_md     TEXT NOT NULL,
  citations   JSONB NOT NULL,
  model       TEXT NOT NULL,
  built_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS debate_sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic       TEXT NOT NULL,
  mdb_ids     INTEGER[] NOT NULL,
  max_turns   INTEGER NOT NULL DEFAULT 6,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS debate_turns (
  id            BIGSERIAL PRIMARY KEY,
  session_id    UUID NOT NULL REFERENCES debate_sessions(id) ON DELETE CASCADE,
  turn_idx      INTEGER NOT NULL,
  speaker_id    INTEGER REFERENCES mdbs(id) ON DELETE SET NULL,
  role          TEXT NOT NULL CHECK (role IN ('moderator','mdb')),
  phase         TEXT,
  content       TEXT NOT NULL,
  citations     JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, turn_idx)
);

CREATE INDEX IF NOT EXISTS debate_turns_session_idx ON debate_turns (session_id, turn_idx);
