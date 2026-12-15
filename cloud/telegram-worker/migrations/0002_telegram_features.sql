CREATE TABLE IF NOT EXISTS activity (
 id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, actor_name TEXT NOT NULL DEFAULT '',
 action TEXT NOT NULL, kind TEXT NOT NULL DEFAULT '', amount INTEGER NOT NULL DEFAULT 0,
 description TEXT NOT NULL DEFAULT '', ref_id TEXT NOT NULL DEFAULT '', photo_file_id TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_action_date ON activity(action,created_at);
CREATE INDEX IF NOT EXISTS idx_activity_ref ON activity(ref_id);
CREATE TABLE IF NOT EXISTS vpn_subscriptions (
 id TEXT PRIMARY KEY, username TEXT NOT NULL, service TEXT NOT NULL, end_date TEXT NOT NULL,
 owner_chat TEXT NOT NULL, actor_chat TEXT NOT NULL, created_at TEXT NOT NULL,
 reminded_3d INTEGER NOT NULL DEFAULT 0, reminded_1d INTEGER NOT NULL DEFAULT 0,
 reminded_expired INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_vpn_subscriptions_end ON vpn_subscriptions(end_date);