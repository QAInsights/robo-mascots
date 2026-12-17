CREATE TABLE IF NOT EXISTS counters (
    key TEXT PRIMARY KEY,
    value INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO counters (key, value) VALUES ('bots_created', 0);

CREATE TABLE IF NOT EXISTS daily_events (
    day TEXT NOT NULL,
    action TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, action)
);

CREATE TABLE IF NOT EXISTS mascot_counts (
    mascot TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0
);
