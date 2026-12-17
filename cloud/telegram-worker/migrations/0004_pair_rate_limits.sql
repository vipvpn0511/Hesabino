-- Store only a one-way hash of the source IP for short-window pairing abuse protection.
CREATE TABLE IF NOT EXISTS pair_attempts (
  ip_hash TEXT PRIMARY KEY,
  window_started TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
