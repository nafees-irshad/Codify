export class ProjectRepo {
  constructor(db) { this.db = db; }
  create({ name, rootPath }) {
    const r = this.db.prepare("INSERT INTO projects (name, root_path) VALUES (?, ?)").run(name, rootPath);
    return this.get(r.lastInsertRowid);
  }
  get(id) { return this.db.prepare("SELECT * FROM projects WHERE id = ?").get(id); }
  getByPath(rootPath) { return this.db.prepare("SELECT * FROM projects WHERE root_path = ?").get(rootPath); }
  list() { return this.db.prepare("SELECT * FROM projects ORDER BY id DESC").all(); }
}
