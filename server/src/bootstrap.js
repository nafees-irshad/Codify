import { config } from "./config/index.js";
import { openDb } from "./db/client.js";
import { createApp } from "./app.js";
import { ProjectRepo } from "./repositories/project.repo.js";
import { SessionRepo } from "./repositories/session.repo.js";
import { MessageRepo } from "./repositories/message.repo.js";
import { ToolCallRepo } from "./repositories/toolcall.repo.js";
import { LLMService } from "./services/llm.service.js";
import { ToolService } from "./services/tool.service.js";
import { ApprovalService } from "./services/approval.service.js";
import { ContextService } from "./services/context.service.js";
import { ProjectService } from "./services/project.service.js";
import { SessionService } from "./services/session.service.js";
import { AgentService } from "./services/agent.service.js";
import { allTools } from "./tools/index.js";

// Builds the whole app and starts listening. Used by server.js and by Electron.
export async function startServer({ port = config.port } = {}) {
  const db = openDb(config.dbPath);

  const projects = new ProjectRepo(db);
  const sessions = new SessionRepo(db);
  const messages = new MessageRepo(db);
  const toolCalls = new ToolCallRepo(db);

  const llm = new LLMService({ apiKey: config.apiKey });
  const tools = new ToolService(allTools);
  const approvals = new ApprovalService();
  const context = new ContextService({
    tokenBudget: config.contextTokenBudget,
  });
  const projectService = new ProjectService({ projects });
  const sessionService = new SessionService({
    sessions,
    messages,
    projects,
    defaultModel: config.defaultModel,
  });
  const agent = new AgentService({
    llm,
    context,
    tools,
    approvals,
    sessions,
    projects,
    messages,
    toolCalls,
    maxSteps: config.maxSteps,
  });

  const app = createApp({
    projectService,
    sessionService,
    agent,
    approvals,
    appConfig: {
      defaultModel: config.defaultModel,
      hasApiKey: () => Boolean(llm.apiKey),
    },
  });

  const server = await new Promise((resolve, reject) => {
    const s = app.listen(port, "127.0.0.1", () => resolve(s));
    s.once("error", (e) => {
      db.close();
      reject(e);
    });
  });

  return {
    server,
    port: server.address().port,
    llm,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      }),
  };
}
