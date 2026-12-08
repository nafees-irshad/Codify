export class SessionRepo {
  constructor(db) {
    this.db = db;
  }
  create({ projectId, title, model }) {
    const r = this.db
      .prepare(
        "INSERT INTO sessions (project_id, title, model) VALUES (?, ?, ?)",
      )
      .run(projectId, title, model);
    return this.get(r.lastInsertRowid);
  }
  get(id) {
    return this.db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
  }
  listByProject(projectId) {
    return this.db
      .prepare(
        "SELECT * FROM sessions WHERE project_id = ? ORDER BY updated_at DESC, id DESC",
      )
      .all(projectId);
  }
  rename(id, title) {
    this.db
      .prepare("UPDATE sessions SET title = ? WHERE id = ?")
      .run(title, id);
  }
  delete(id) {
    this.db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
  }
  touch(id) {
    this.db
      .prepare(
        "UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      )
      .run(id);
  }
}
