import { randomUUID } from "node:crypto";

export class ApprovalService {
  constructor() { this.pending = new Map(); }

  request({ sessionId, name, args, emit }) {
    const id = randomUUID();
    return new Promise((resolve) => {
      this.pending.set(id, { sessionId, resolve });
      emit("approval_required", { id, name, args });
    });
  }

  respond(id, allow) {
    const p = this.pending.get(id);
    if (!p) return false;
    this.pending.delete(id);
    p.resolve(Boolean(allow));
    return true;
  }

  cancelSession(sessionId) {
    for (const [id, p] of this.pending) {
      if (p.sessionId === sessionId) { this.pending.delete(id); p.resolve(false); }
    }
  }
}
