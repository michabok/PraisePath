import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'praisepath.db');
const db = new Database(dbPath);

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    start_time TEXT NOT NULL, -- ISO string or HH:mm
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL DEFAULT 0, -- in seconds
    type TEXT DEFAULT 'normal', -- 'normal', 'song', 'header'
    order_index INTEGER NOT NULL,
    tech_audio TEXT,
    tech_video TEXT,
    tech_presenting TEXT,
    tech_lighting TEXT,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
  );
  
  CREATE TABLE IF NOT EXISTS app_state (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Migration to add active_item_id and started_at if they don't exist
try {
  db.exec(`ALTER TABLE services ADD COLUMN active_item_id INTEGER`);
} catch (e) {
  // Column likely exists
}

try {
  db.exec(`ALTER TABLE services ADD COLUMN started_at TEXT`);
} catch (e) {
  // Column likely exists
}

export default db;
