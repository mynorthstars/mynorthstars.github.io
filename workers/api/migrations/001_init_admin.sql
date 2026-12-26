-- Alyafie Group Admin D1 Schema â€“ v1
-- Enterprise-grade admin system with RBAC, OTP auth, stock management, audit logs.
-- Kept in sync with ensureSchema() in src/worker.mjs (the Worker applies this
-- schema idempotently at runtime; this file is the canonical reference).

-- Rate limiting buckets (per IP, per endpoint).
CREATE TABLE IF NOT EXISTS rate_limits (
  id TEXT PRIMARY KEY,
  quantity INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL
);

-- Per-account login lockout after repeated failed OTP attempts.
CREATE TABLE IF NOT EXISTS login_attempts (
  user_id TEXT PRIMARY KEY,
  failures INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Small key/value store used for runtime config lookups (e.g. webhook secrets).
CREATE TABLE IF NOT EXISTS admin_kv (
  key TEXT PRIMARY KEY,
  value TEXT
);

-- Admin users with role-based access control.
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL COLLATE NOCASE,
  alias_email TEXT,
  name TEXT,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'staff')),
  business TEXT NOT NULL DEFAULT 'group',
  is_active INTEGER NOT NULL DEFAULT 1,
  profile_photo_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Admin sessions (OTP-based, short-lived).
CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip TEXT,
  user_agent TEXT
);

-- One-time 2FA fallback codes (hashed) used when email OTP is unavailable.
CREATE TABLE IF NOT EXISTS backup_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Per-user permission overrides (RBAC: role defaults + allow/deny ticks).
CREATE TABLE IF NOT EXISTS user_permissions (
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL,
  allowed INTEGER NOT NULL DEFAULT 1,
  updated_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, permission)
);

-- Stock inventory for packages, services, and ecommerce products.
CREATE TABLE IF NOT EXISTS stock_items (
  id TEXT PRIMARY KEY, -- e.g. 'malaysia-0', 'services-0', 'soya-250'
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('package', 'service', 'product')),
  quantity INTEGER NOT NULL DEFAULT 0,
  reserved INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  unit_cost REAL,
  supplier TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Stock adjustment audit trail.
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id TEXT PRIMARY KEY,
  stock_item_id TEXT NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
  change_type TEXT NOT NULL CHECK (change_type IN ('sale', 'restock', 'adjustment', 'refund')),
  quantity_change INTEGER NOT NULL,
  reason TEXT,
  performed_by TEXT REFERENCES admin_users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Audit log for all admin actions.
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details TEXT,
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Staff messaging (Alyafie Group app Stage 1).
CREATE TABLE IF NOT EXISTS staff_threads (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('direct', 'department', 'ceo_guidance', 'customer_inquiry')),
  department TEXT,
  business TEXT,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_thread_members (
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  last_read_at TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (thread_id, user_id)
);

CREATE TABLE IF NOT EXISTS staff_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'system')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Staff calls (1:1 signaling).
CREATE TABLE IF NOT EXISTS staff_calls (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  caller_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  callee_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('audio', 'video')),
  status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'accepted', 'declined', 'ended')),
  offer TEXT,
  answer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_call_ice (
  id TEXT PRIMARY KEY,
  call_id TEXT NOT NULL REFERENCES staff_calls(id) ON DELETE CASCADE,
  side TEXT NOT NULL CHECK (side IN ('caller', 'callee')),
  candidate TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Group calls (mesh rooms, capped at 6 participants).
CREATE TABLE IF NOT EXISTS staff_call_rooms (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('audio', 'video')),
  started_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'ended')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_call_participants (
  room_id TEXT NOT NULL REFERENCES staff_call_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'joined' CHECK (status IN ('joined', 'left')),
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS staff_call_peers (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES staff_call_rooms(id) ON DELETE CASCADE,
  from_user TEXT NOT NULL,
  to_user TEXT NOT NULL,
  offer TEXT,
  answer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (room_id, from_user, to_user)
);

CREATE TABLE IF NOT EXISTS staff_call_peer_ice (
  id TEXT PRIMARY KEY,
  peer_id TEXT NOT NULL REFERENCES staff_call_peers(id) ON DELETE CASCADE,
  from_user TEXT NOT NULL,
  candidate TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for common queries.
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_backup_codes_user ON backup_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_user ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_items_type ON stock_items(type);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_item ON stock_adjustments(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_created ON stock_adjustments(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_staff_messages_thread ON staff_messages(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_members_user ON staff_thread_members(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_calls_thread ON staff_calls(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_call_ice_call ON staff_call_ice(call_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_rooms_thread ON staff_call_rooms(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_peers_room ON staff_call_peers(room_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_peer_ice_peer ON staff_call_peer_ice(peer_id, created_at);

-- Seed default super_admin (email must be set via wrangler secret ADMIN_SEED_EMAIL).
-- The seed is applied by the Worker on first run if ADMIN_SEED_EMAIL is configured.
