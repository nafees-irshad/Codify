import { HttpError } from "../utils/httpError.js";

export class SessionService {
  constructor({ sessions, messages, projects, defaultModel }) {
    Object.assign(this, { sessions, messages, projects, defaultModel });
  }
  create({ projectId, title, model }) {
    if (!this.projects.get(projectId))
      throw new HttpError(404, "Project not found");
    return this.sessions.create({
      projectId,
      title: title || "New session",
      model: model || this.defaultModel,
    });
  }
  get(id) {
    const s = this.sessions.get(id);
    if (!s) throw new HttpError(404, "Session not found");
    return s;
  }
  listByProject(projectId) {
    return this.sessions.listByProject(projectId);
  }
  remove(id) {
    this.get(id);
    this.sessions.delete(id);
  }
  history(id) {
    this.get(id);
    return this.messages.list(id);
  }
}
