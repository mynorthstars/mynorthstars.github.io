-- Business-unit scoping for staff, mailboxes and chat.
-- The Worker applies the same change idempotently at runtime (ensureSchema),
-- so this file documents the D1 migration for manual application.

ALTER TABLE admin_users ADD COLUMN business TEXT NOT NULL DEFAULT 'group';
ALTER TABLE staff_threads ADD COLUMN business TEXT;
