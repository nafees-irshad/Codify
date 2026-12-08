import { Router } from "express";
import { wrap } from "../middleware/errorHandler.js";
import { projectsController } from "../controllers/projects.controller.js";
import { sessionsController } from "../controllers/sessions.controller.js";
import { chatController } from "../controllers/chat.controller.js";
import { configController } from "../controllers/config.controller.js";
import { approvalsController } from "../controllers/approvals.controller.js";

export function buildRouter(deps) {
  const r = Router();
  const projects = projectsController(deps);
  const sessions = sessionsController(deps);
  const chat = chatController(deps);
  const approvals = approvalsController(deps);
  const cfg = configController(deps);

  r.get("/config", wrap(cfg.get));
  r.post("/projects", wrap(projects.create));
  r.get("/projects", wrap(projects.list));
  r.post("/sessions", wrap(sessions.create));
  r.get("/sessions", wrap(sessions.list));
  r.delete("/sessions/:id", wrap(sessions.remove));
  r.get("/sessions/:id/messages", wrap(sessions.history));
  r.post("/sessions/:id/messages", wrap(chat.send));
  r.post("/approvals/:id", wrap(approvals.respond));
  return r;
}
