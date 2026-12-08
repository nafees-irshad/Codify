export class MessageRepo {
  constructor(db) { this.db = db; }
  add(sessionId, { role, content = null, tool_calls, tool_call_id }) {
    this.db
      .prepare("INSERT INTO messages (session_id, role, content, tool_calls, tool_call_id) VALUES (?, ?, ?, ?, ?)")
      .run(sessionId, role, content, tool_calls?.length ? JSON.stringify(tool_calls) : null, tool_call_id ?? null);
  }
  list(sessionId) {
    return this.db
      .prepare("SELECT id, role, content, tool_calls, tool_call_id FROM messages WHERE session_id = ? ORDER BY id")
      .all(sessionId)
      .map((r) => {
        const m = { id: r.id, role: r.role, content: r.content };
        if (r.tool_calls) m.tool_calls = JSON.parse(r.tool_calls);
        if (r.tool_call_id) m.tool_call_id = r.tool_call_id;
        return m;
      });
  }
}
