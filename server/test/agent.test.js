import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AgentService } from "../src/services/agent.service.js";
import {
  ContextService,
  windowMessages,
} from "../src/services/context.service.js";
import { ToolService } from "../src/services/tool.service.js";
import { ApprovalService } from "../src/services/approval.service.js";
import { allTools } from "../src/tools/index.js";

function setup(script, { approve = true } = {}) {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "agent-t-")),
  );
  fs.writeFileSync(path.join(root, "f.txt"), "alpha");
  const store = [];
  const messages = {
    add: (_s, m) => store.push({ id: store.length + 1, ...m }),
    list: () => [...store],
  };
  const toolCalls = { log: () => {} };
  const renames = [];
  const sessions = {
    get: () => ({ id: 1, project_id: 1, model: "x", title: "New session" }),
    touch: () => {},
    rename: (_id, title) => renames.push(title),
  };
  const projects = { get: () => ({ id: 1, root_path: root }) };
  let i = 0;
  const llm = { chat: async () => script[i++] };
  const approvals = new ApprovalService();
  const events = [];
  const emit = (type, data) => {
    events.push(type);
    if (type === "approval_required")
      queueMicrotask(() => approvals.respond(data.id, approve));
  };
  const agent = new AgentService({
    llm,
    context: new ContextService(),
    tools: new ToolService(allTools),
    approvals,
    sessions,
    projects,
    messages,
    toolCalls,
  });
  return { agent, emit, events, store, root, renames };
}

const call = (id, name, args) => ({
  id,
  type: "function",
  function: { name, arguments: JSON.stringify(args) },
});

test("agent loop: read, approved edit, final answer", async () => {
  const { agent, emit, events, store, root } = setup([
    { content: null, tool_calls: [call("c1", "read_file", { path: "f.txt" })] },
    {
      content: null,
      tool_calls: [
        call("c2", "edit_file", {
          path: "f.txt",
          old_string: "alpha",
          new_string: "beta",
        }),
      ],
    },
    { content: "Done." },
  ]);
  await agent.run({ sessionId: 1, userText: "change alpha to beta", emit });
  assert.equal(fs.readFileSync(path.join(root, "f.txt"), "utf8"), "beta");
  assert.ok(events.includes("approval_required"));
  assert.equal(events.at(-1), "done");
  assert.equal(store.filter((m) => m.role === "tool").length, 2);
});

test("agent loop: denied edit leaves the file untouched", async () => {
  const { agent, emit, root, store } = setup(
    [
      {
        content: null,
        tool_calls: [
          call("c1", "write_file", { path: "f.txt", content: "NEW" }),
        ],
      },
      { content: "Okay, not changing it." },
    ],
    { approve: false },
  );
  await agent.run({ sessionId: 1, userText: "overwrite", emit });
  assert.equal(fs.readFileSync(path.join(root, "f.txt"), "utf8"), "alpha");
  assert.match(store.find((m) => m.role === "tool").content, /denied/);
});

test("agent loop: tool errors go back to the model, not crash", async () => {
  const { agent, emit, store } = setup([
    {
      content: null,
      tool_calls: [call("c1", "read_file", { path: "../../etc/passwd" })],
    },
    { content: "Cannot read that." },
  ]);
  await agent.run({ sessionId: 1, userText: "read it", emit });
  assert.match(
    store.find((m) => m.role === "tool").content,
    /^Error:.*outside/,
  );
});

test("windowMessages starts at a user message and keeps tool pairs together", () => {
  const msgs = [
    { role: "user", content: "a".repeat(400) },
    { role: "assistant", content: null, tool_calls: [{ id: "1" }] },
    { role: "tool", tool_call_id: "1", content: "b".repeat(400) },
    { role: "user", content: "c" },
    { role: "assistant", content: "d" },
  ];
  const w = windowMessages(msgs, 60);
  assert.equal(w[0].role, "user");
  assert.equal(w[0].content, "c");
});

test("first message becomes the session title", async () => {
  const { agent, emit, renames } = setup([{ content: "Hi." }]);
  await agent.run({
    sessionId: 1,
    userText: "  Add a subtract\n function  ",
    emit,
  });
  assert.deepEqual(renames, ["Add a subtract function"]);
});
