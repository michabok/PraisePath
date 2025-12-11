import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "praisepath.db");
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

try {
	db.exec(`ALTER TABLE services ADD COLUMN total_timer_mode TEXT DEFAULT 'elapsed'`);
} catch (e) {
	// Column likely exists
}

try {
	db.exec(`ALTER TABLE services ADD COLUMN total_timer_started_at TEXT`);
} catch (e) {
	// Column likely exists
}

try {
	db.exec(`ALTER TABLE services ADD COLUMN total_timer_paused INTEGER DEFAULT 0`);
} catch (e) {
	// Column likely exists
}

try {
	db.exec(`ALTER TABLE services ADD COLUMN total_timer_duration INTEGER DEFAULT 1800`);
} catch (e) {
	// Column likely exists
}

try {
	db.exec(`ALTER TABLE services ADD COLUMN total_timer_target_time TEXT`);
} catch (e) {
	// Column likely exists
}

try {
	db.exec(`ALTER TABLE services ADD COLUMN total_timer_offset INTEGER DEFAULT 0`);
} catch (e) {
	// Column likely exists
}

// Migration: Convert old HH:mm format to YYYY-MM-DDTHH:mm format
try {
	const services = db.prepare("SELECT id, start_time FROM services").all() as Array<{
		id: number;
		start_time: string;
	}>;
	const updateStmt = db.prepare("UPDATE services SET start_time = ? WHERE id = ?");

	for (const service of services) {
		// Check if start_time is in old format (HH:mm) vs new format (YYYY-MM-DDTHH:mm)
		if (service.start_time && !service.start_time.includes("T")) {
			// Old format detected, convert to new format using today's date
			const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
			const newStartTime = `${today}T${service.start_time}`;
			updateStmt.run(newStartTime, service.id);
		}
	}
} catch (e) {
	console.error("Migration error:", e);
}

export default db;
