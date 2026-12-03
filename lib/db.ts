import "server-only";

import Database from "better-sqlite3";
import path from "path";

const globalForDatabase = globalThis as typeof globalThis & {
	praisePathDatabase?: Database.Database;
};

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "praisepath.db");
const db = globalForDatabase.praisePathDatabase ?? new Database(dbPath);

const initializeDatabase = db.transaction(() => {
	db.exec(`
		CREATE TABLE IF NOT EXISTS services (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			title TEXT NOT NULL,
			start_time TEXT NOT NULL,
			created_at TEXT DEFAULT CURRENT_TIMESTAMP
		);

		CREATE TABLE IF NOT EXISTS items (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			service_id INTEGER NOT NULL,
			title TEXT NOT NULL,
			description TEXT,
			duration INTEGER NOT NULL DEFAULT 0,
			type TEXT DEFAULT 'normal',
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

	const serviceColumns = new Set(
		(db.pragma("table_info(services)") as { name: string }[]).map(({ name }) => name)
	);
	const columnsToAdd = {
		active_item_id: "INTEGER",
		started_at: "TEXT",
		total_timer_mode: "TEXT DEFAULT 'elapsed'",
		total_timer_started_at: "TEXT",
		total_timer_paused: "INTEGER DEFAULT 0",
		total_timer_duration: "INTEGER DEFAULT 1800",
		total_timer_target_time: "TEXT",
		total_timer_offset: "INTEGER DEFAULT 0",
	};

	for (const [column, definition] of Object.entries(columnsToAdd)) {
		if (!serviceColumns.has(column)) {
			db.exec(`ALTER TABLE services ADD COLUMN ${column} ${definition}`);
		}
	}

	const services = db.prepare("SELECT id, start_time FROM services").all() as {
		id: number;
		start_time: string;
	}[];
	const updateStartTime = db.prepare("UPDATE services SET start_time = ? WHERE id = ?");
	const today = new Date().toISOString().slice(0, 10);

	for (const service of services) {
		if (service.start_time && !service.start_time.includes("T")) {
			updateStartTime.run(`${today}T${service.start_time}`, service.id);
		}
	}
});

initializeDatabase();
globalForDatabase.praisePathDatabase = db;

export default db;
