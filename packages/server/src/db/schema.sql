-- Glowing Neon Glitter database schema
-- See PRD §5 for the data model.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  handle        TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  display_name  TEXT NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_handle ON users(handle);

CREATE TABLE IF NOT EXISTS oauth_identities (
  user_id          TEXT NOT NULL,
  provider         TEXT NOT NULL,
  provider_user_id TEXT NOT NULL,
  PRIMARY KEY (provider, provider_user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,        -- the session token (cookie value)
  user_id    TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS characters (
  user_id        TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  body_id        TEXT NOT NULL,
  body_color     TEXT NOT NULL,
  head_id        TEXT NOT NULL,
  eyes_id        TEXT NOT NULL,
  nose_id        TEXT NOT NULL,
  mouth_id       TEXT NOT NULL,
  accessory_ids  TEXT NOT NULL DEFAULT '[]',
  updated_at     INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sites (
  id            TEXT PRIMARY KEY,
  owner_id      TEXT NOT NULL,
  domain        TEXT NOT NULL UNIQUE,
  site_name     TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('berries', 'gold', 'wood')),
  site_key      TEXT NOT NULL UNIQUE,
  verified_at   INTEGER,
  created_at    INTEGER NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sites_owner ON sites(owner_id);
CREATE INDEX IF NOT EXISTS idx_sites_verified ON sites(verified_at) WHERE verified_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS visits (
  id          TEXT PRIMARY KEY,
  visitor_id  TEXT NOT NULL,
  site_id     TEXT NOT NULL,
  emoji       TEXT NOT NULL,
  note        TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  visit_date  TEXT NOT NULL,           -- UTC YYYY-MM-DD, derived at insert
  FOREIGN KEY (visitor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE,
  UNIQUE (visitor_id, site_id, visit_date)
);

CREATE INDEX IF NOT EXISTS idx_visits_site_date ON visits(site_id, visit_date);
CREATE INDEX IF NOT EXISTS idx_visits_site_recent ON visits(site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_visitor_recent ON visits(visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS resource_balances (
  user_id       TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  balance       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, resource_type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resource_ledger (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  amount        INTEGER NOT NULL,
  reason        TEXT NOT NULL,
  ref_id        TEXT,
  created_at    INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ledger_user_recent ON resource_ledger(user_id, created_at DESC);
