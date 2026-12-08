export class ToolCallRepo {
  constructor(db) { this.db = db; }
  log({ sessionId, callId, name, args, result, status }) {
    this.db
      .prepare("INSERT INTO tool_calls (session_id, call_id, name, args, result, status) VALUES (?, ?, ?, ?, ?, ?)")
      .run(sessionId, callId ?? null, name, JSON.stringify(args ?? {}), result ?? null, status);
  }
}
