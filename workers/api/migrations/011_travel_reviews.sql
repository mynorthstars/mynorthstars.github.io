-- Travel content reviews for destinations, cities, hotels, attractions,
-- restaurants and malls. Submissions start as 'pending' and are approved from
-- the admin panel (/admin/reviews); the public API only returns approved rows.
CREATE TABLE IF NOT EXISTS travel_reviews (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('destination', 'city', 'hotel', 'attraction', 'restaurant', 'mall')),
  entity_id TEXT NOT NULL,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  moderated_by TEXT,
  moderated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_travel_reviews_entity ON travel_reviews(entity_type, entity_id, status);
