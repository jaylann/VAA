CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS mdbs (
  id              INTEGER PRIMARY KEY,
  name            TEXT    NOT NULL,
  party           TEXT    NOT NULL,
  wahlkreis_nr    INTEGER,
  bundesland      TEXT,
  photo_url       TEXT,
  aw_url          TEXT,
  email           TEXT,
  web_form_url    TEXT
);

CREATE INDEX IF NOT EXISTS mdbs_party_idx ON mdbs (party);

CREATE TABLE IF NOT EXISTS protocols (
  id              TEXT    PRIMARY KEY,
  wahlperiode     INTEGER NOT NULL,
  sitzung         INTEGER NOT NULL,
  date            DATE,
  pdf_url         TEXT,
  xml_url         TEXT,
  parsed_at       TIMESTAMPTZ,
  ingested_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS protocols_wp_idx ON protocols (wahlperiode, sitzung);

CREATE TABLE IF NOT EXISTS speeches (
  id              TEXT    PRIMARY KEY,
  protocol_id     TEXT    NOT NULL REFERENCES protocols(id) ON DELETE CASCADE,
  mdb_id          INTEGER REFERENCES mdbs(id) ON DELETE SET NULL,
  redner_name     TEXT,
  fraktion        TEXT,
  role            TEXT,
  agenda_top      TEXT,
  agenda_title    TEXT,
  raw_text        TEXT    NOT NULL,
  word_count      INTEGER NOT NULL DEFAULT 0,
  embedded_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS speeches_mdb_idx       ON speeches (mdb_id);
CREATE INDEX IF NOT EXISTS speeches_protocol_idx  ON speeches (protocol_id);

CREATE TABLE IF NOT EXISTS speech_chunks (
  id              BIGSERIAL PRIMARY KEY,
  speech_id       TEXT    NOT NULL REFERENCES speeches(id) ON DELETE CASCADE,
  mdb_id          INTEGER REFERENCES mdbs(id) ON DELETE SET NULL,
  chunk_idx       INTEGER NOT NULL,
  text            TEXT    NOT NULL,
  token_count     INTEGER NOT NULL,
  embedding       vector(3072),
  UNIQUE (speech_id, chunk_idx)
);

CREATE INDEX IF NOT EXISTS speech_chunks_mdb_idx ON speech_chunks (mdb_id);
-- ivfflat works up to 2000 dims; for 3072 dims use HNSW with halfvec, or
-- skip the ANN index and rely on a scoped exact search (small per-MdB sets).
-- We rely on the mdb_id btree to keep the cosine scan cheap.

CREATE TABLE IF NOT EXISTS votes (
  mdb_id          INTEGER NOT NULL REFERENCES mdbs(id) ON DELETE CASCADE,
  poll_id         TEXT    NOT NULL,
  vote            TEXT    NOT NULL,
  PRIMARY KEY (mdb_id, poll_id)
);

CREATE INDEX IF NOT EXISTS votes_poll_idx ON votes (poll_id);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  mdb_id          INTEGER NOT NULL REFERENCES mdbs(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id              BIGSERIAL PRIMARY KEY,
  session_id      UUID    NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role            TEXT    NOT NULL,
  content         TEXT    NOT NULL,
  citations       JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
