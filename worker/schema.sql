-- The guest notes on waken.dev. Run once per database:
--   npm run db:init          (the real D1 database)
--   npm run db:init:local    (the local one wrangler dev uses)
CREATE TABLE IF NOT EXISTS notes (
  id          TEXT PRIMARY KEY,                 -- random, 12 chars: also the visitor's handle on their own note
  body        TEXT NOT NULL,                    -- plain text, at most 140 characters, links taken out
  name        TEXT NOT NULL DEFAULT '',         -- optional signature, at most 24 characters
  color       TEXT NOT NULL,                    -- one of the paper colours (see COLORS in src/index.js)
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  ip_hash     TEXT NOT NULL,                    -- a keyed hash of the address, only for the rate limit; never the address
  created_at  INTEGER NOT NULL,                 -- ms since the epoch
  decided_at  INTEGER
);
CREATE INDEX IF NOT EXISTS notes_status_time ON notes (status, created_at DESC);
CREATE INDEX IF NOT EXISTS notes_ip_time ON notes (ip_hash, created_at);
