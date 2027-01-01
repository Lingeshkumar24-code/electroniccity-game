CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS iru_turns (
  player uuid NOT NULL,
  speaker text NOT NULL,
  key text NOT NULL,
  memory jsonb NOT NULL,
  features vector(384) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(player, speaker, key)
);
REVOKE ALL ON iru_turns FROM PUBLIC;
