import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../migrations",
);

// Prefer Node's built-in SQLite (no native build, works inside Electron).
// Fall back to better-sqlite3 on older Node versions.
async function loadDriver() {
  try {
    return (await import("node:sqlite")).DatabaseSync;
  } catch {
    return (await import("better-sqlite3")).default;
  }
}
const Driver = await loadDriver();

export function openDb(dbPath) {
  const db = new Driver(dbPath);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  migrate(db);
  return db;
}

export function migrate(db, dir = defaultDir) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const done = new Set(
    db
      .prepare("SELECT name FROM schema_migrations")
      .all()
      .map((r) => r.name),
  );
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    db.exec("BEGIN");
    try {
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(f);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    console.log(`[db] applied migration ${f}`);
  }
}
