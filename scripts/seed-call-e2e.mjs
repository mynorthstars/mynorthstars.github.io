// Prints a SQL file that seeds two staff users, their sessions and a direct
// thread into the LOCAL D1 database used by the Playwright call test.
// Usage: node scripts/seed-call-e2e.mjs  (then pipe the printed path into
//        wrangler d1 execute northstar-admin --local --file=<path>)
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const hash = (token) => createHash('sha256').update(token).digest('hex');
const expires = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

const sql = `
INSERT OR REPLACE INTO admin_users (id, email, name, role, is_active) VALUES
  ('usr_caller', 'caller@test.local', 'Caller', 'staff', 1),
  ('usr_callee', 'callee@test.local', 'Callee', 'staff', 1),
  ('usr_carol', 'carol@test.local', 'Carol', 'staff', 1);
INSERT OR REPLACE INTO admin_sessions (id, user_id, token_hash, expires_at, ip, user_agent) VALUES
  ('sess_caller', 'usr_caller', '${hash('e2e-caller-token')}', '${expires}', '127.0.0.1', 'e2e'),
  ('sess_callee', 'usr_callee', '${hash('e2e-callee-token')}', '${expires}', '127.0.0.1', 'e2e'),
  ('sess_carol', 'usr_carol', '${hash('e2e-carol-token')}', '${expires}', '127.0.0.1', 'e2e');
INSERT OR REPLACE INTO staff_threads (id, title, type, created_by) VALUES
  ('thr_e2e', 'E2E Call Thread', 'direct', 'usr_caller'),
  ('thr_group', 'E2E Group Call Thread', 'department', 'usr_caller');
INSERT OR REPLACE INTO staff_thread_members (thread_id, user_id) VALUES
  ('thr_e2e', 'usr_caller'),
  ('thr_e2e', 'usr_callee'),
  ('thr_group', 'usr_caller'),
  ('thr_group', 'usr_callee'),
  ('thr_group', 'usr_carol');
`;

const file = join(tmpdir(), 'northstar-call-e2e.sql');
writeFileSync(file, sql);
console.log(file);
