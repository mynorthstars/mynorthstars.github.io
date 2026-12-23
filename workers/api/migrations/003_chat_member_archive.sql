-- Chat isolation follow-up: archiving is per member, not per thread.
-- The Worker applies this idempotently at runtime (ensureSchema).

ALTER TABLE staff_thread_members ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0;
