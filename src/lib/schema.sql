CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    skills TEXT NOT NULL,
    capacity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    priority INTEGER NOT NULL,
    required_skill TEXT NOT NULL,
    effort INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    assigned_agent_id TEXT,
    unassigned_reason TEXT
);
