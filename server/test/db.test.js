import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDb } from "../src/db/client.js";
import { ProjectRepo } from "../src/repositories/project.repo.js";
import { SessionRepo } from "../src/repositories/session.repo.js";
import { MessageRepo } from "../src/repositories/message.repo.js";
import { ToolCallRepo } from "../src/repositories/toolcall.repo.js";
import { ProjectService } from "../src/services/project.service.js";
import { AgentService } from "../src/services/agent.service.js";
import { ContextService } from "../src/services/context.service.js";
import { ToolService } from "../src/services/tool.service.js";
import { ApprovalService } from "../src/services/approval.service.js";
import { allTools } from "../src/tools/index.js";

const tmp = () =>
  fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "codify-")));

test("migrations run once and repositories round-trip", () => {
  const db = openDb(":memory:");
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM schema_migrations").get().n,
    1,
  );

  const projects = new ProjectRepo(db),
    sessions = new SessionRepo(db),
    messages = new MessageRepo(db);
  const p = projects.create({ name: "x", rootPath: "/tmp/x" });
  const s = sessions.create({
    projectId: p.id,
    title: "New session",
    model: "m",
  });
  messages.add(s.id, { role: "user", content: "hi" });
  messages.add(s.id, {
    role: "assistant",
    content: null,
    tool_calls: [{ id: "c1", function: { name: "glob", arguments: "{}" } }],
  });
  messages.add(s.id, { role: "tool", tool_call_id: "c1", content: "ok" });

  const list = messages.list(s.id);
  assert.equal(list.length, 3);
  assert.equal(list[1].tool_calls[0].id, "c1");
  assert.equal(list[2].tool_call_id, "c1");

  sessions.rename(s.id, "Renamed");
  assert.equal(sessions.get(s.id).title, "Renamed");
  sessions.delete(s.id);
  assert.equal(messages.list(s.id).length, 0); // cascade delete
});

test("project service: missing folder needs create flag", () => {
  const db = openDb(":memory:");
  const svc = new ProjectService({ projects: new ProjectRepo(db) });
  const target = path.join(tmp(), "brand", "new");
  assert.throws(
    () => svc.create({ rootPath: target }),
    (e) => e.code === "PATH_NOT_FOUND" && e.status === 404,
  );
  const p = svc.create({ rootPath: target, create: true });
  assert.ok(fs.statSync(target).isDirectory());
  assert.equal(svc.create({ rootPath: target }).id, p.id); // same folder, same project
});

test("full agent run on real SQLite: 'create file' writes the file", async () => {
  const db = openDb(":memory:");
  const projects = new ProjectRepo(db),
    sessions = new SessionRepo(db),
    messages = new MessageRepo(db),
    toolCalls = new ToolCallRepo(db);
  const root = tmp();
  const p = projects.create({ name: "t", rootPath: root });
  const s = sessions.create({
    projectId: p.id,
    title: "New session",
    model: "m",
  });

  const script = [
    {
      content: null,
      tool_calls: [
        {
          id: "c1",
          type: "function",
          function: {
            name: "write_file",
            arguments: JSON.stringify({
              path: "src/hello.js",
              content: "console.log('hi');\n",
            }),
          },
        },
      ],
    },
    { content: "Created src/hello.js." },
  ];
  let i = 0;
  const approvals = new ApprovalService();
  const events = [];
  const emit = (type, d) => {
    events.push(type);
    if (type === "approval_required")
      queueMicrotask(() => approvals.respond(d.id, true));
  };
  const agent = new AgentService({
    llm: { chat: async () => script[i++] },
    context: new ContextService(),
    tools: new ToolService(allTools),
    approvals,
    sessions,
    projects,
    messages,
    toolCalls,
  });

  await agent.run({
    sessionId: s.id,
    userText: "create src/hello.js that logs hi",
    emit,
  });

  assert.equal(
    fs.readFileSync(path.join(root, "src", "hello.js"), "utf8"),
    "console.log('hi');\n",
  );
  assert.equal(events.at(-1), "done");
  assert.equal(sessions.get(s.id).title, "create src/hello.js that logs hi");
  assert.equal(messages.list(s.id).length, 4); // user, assistant(tool call), tool, assistant
});

test("system prompt tells the model to create files with tools", () => {
  const text = new ContextService().systemPrompt("/p").content;
  assert.match(text, /write_file/);
  assert.match(text, /Never just paste the code/);
});
