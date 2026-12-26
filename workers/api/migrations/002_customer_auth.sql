-- Alyafie Group Customer Auth D1 Schema â€“ v2
-- Customer accounts (email + password), sessions and inquiries.
-- Kept in sync with ensureSchema() in src/worker.mjs (the Worker applies this
-- schema idempotently at runtime; this file is the canonical reference).
-- Timestamps are Unix milliseconds (Date.now()).

-- Customers who register with an email + password. Guests may browse and
-- inquire without an account.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  recovery_code_hash TEXT NOT NULL,
  profile_json TEXT NOT NULL DEFAULT '{}',
  pw_change_day TEXT,
  pw_change_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Customer sessions. token_hash = SHA-256 of the random 32-byte session token
-- held only in an HttpOnly cookie.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

-- Customer inquiries / package requests. Logged-in users are linked via
-- user_id; guests supply contact_email directly (no login wall).
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  contact_email TEXT NOT NULL COLLATE NOCASE,
  package_slug TEXT,
  message TEXT,
  created_at INTEGER NOT NULL
);

-- Indexes for common queries.
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_user ON inquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at);
