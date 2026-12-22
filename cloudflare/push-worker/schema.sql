CREATE TABLE IF NOT EXISTS subscriptions (
  endpoint_hash TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  auth_hash TEXT NOT NULL,
  timezone TEXT NOT NULL,
  times_json TEXT NOT NULL,
  enabled_json TEXT NOT NULL,
  last_sent_key TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_updated_at
  ON subscriptions (updated_at);

CREATE TABLE IF NOT EXISTS subscription_prefs (
  endpoint_hash TEXT PRIMARY KEY,
  bible_version TEXT NOT NULL DEFAULT 'WEB',
  hidden_ids_json TEXT NOT NULL DEFAULT '[]',
  custom_verses_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);

