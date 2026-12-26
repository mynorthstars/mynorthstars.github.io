-- Alyafie Group Customer Password-Reset OTP Schema â€“ v10
-- One-time reset codes delivered via Brevo (customer auth, separate from
-- the Resend admin/staff mail flow).
-- Timestamps are Unix seconds (Math.floor(Date.now() / 1000)).
-- Applied idempotently at runtime by ensureSchema() in src/worker.mjs.

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_password_resets_email_created ON password_resets (email, created_at);
