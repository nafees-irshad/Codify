import { test } from "node:test";
import assert from "node:assert/strict";
import { chatReducer, EMPTY_CHAT } from "../src/store/chatReducer.js";
import { groupItems, groupSessions, formatArgs, resultLine } from "../src/format.js";
import { historyToItems } from "../src/history.js";

test("reducer: stream lifecycle with approval", () => {
  let s = {};
  s = chatReducer(s, { type: "start", sid: 1 });
  s = chatReducer(s, { type: "push", sid: 1, item: { kind: "user", text: "hi" } });
  s = chatReducer(s, { type: "push", sid: 1, item: { kind: "tool", id: "a", name: "edit_file", args: {}, status: "running", result: "" } });
  s = chatReducer(s, { type: "attachApproval", sid: 1, name: "edit_file", approvalId: "ap1" });
  assert.equal(s[1].items[1].approvalId, "ap1");
  s = chatReducer(s, { type: "patchTool", sid: 1, id: "a", patch: { status: "done", approvalId: null } });
  s = chatReducer(s, { type: "finish", sid: 1 });
  assert.equal(s[1].running, false);
  assert.equal(s[1].items[1].status, "done");
});

test("reducer: sessions are independent; history never overwrites a live chat", () => {
  let s = {};
  s = chatReducer(s, { type: "start", sid: 1 });
  s = chatReducer(s, { type: "push", sid: 1, item: { kind: "user", text: "live" } });
  s = chatReducer(s, { type: "loaded", sid: 1, items: [] });
  assert.equal(s[1].items.length, 1);
  assert.deepEqual(s[2] ?? EMPTY_CHAT, EMPTY_CHAT);
  s = chatReducer(s, { type: "remove", sid: 1 });
  assert.equal(s[1], undefined);
});

test("reducer: finish marks unfinished tools as interrupted", () => {
  let s = chatReducer({}, { type: "push", sid: 1, item: { kind: "tool", id: "a", status: "running" } });
  s = chatReducer(s, { type: "finish", sid: 1 });
  assert.equal(s[1].items[0].status, "interrupted");
});

test("groupItems merges consecutive tools", () => {
  const g = groupItems([{ kind: "user" }, { kind: "tool" }, { kind: "tool" }, { kind: "assistant" }, { kind: "tool" }]);
  assert.deepEqual(g.map((x) => x.kind), ["user", "toolgroup", "assistant", "toolgroup"]);
  assert.equal(g[1].tools.length, 2);
});

test("groupSessions buckets by age and favourites", () => {
  const iso = (ms) => new Date(Date.now() - ms).toISOString().slice(0, 19).replace("T", " ");
  const sessions = [
    { id: 1, title: "A", updated_at: iso(1000) },
    { id: 2, title: "B", updated_at: iso(3 * 86400000) },
    { id: 3, title: "C", updated_at: iso(40 * 86400000) },
    { id: 4, title: "D", updated_at: iso(1000) },
  ];
  const g = groupSessions(sessions, [4], "");
  assert.deepEqual(g.map((x) => x.label), ["Favourites", "Today", "Last 7 days", "Older"]);
  assert.equal(groupSessions(sessions, [], "b")[0].items[0].id, 2);
});

test("formatArgs and resultLine", () => {
  assert.equal(formatArgs({ path: "a.js" }), '{ path: "a.js" }');
  assert.match(formatArgs({ s: "x".repeat(100) }), /…/);
  assert.equal(resultLine({ name: "read_file", status: "done", result: "1\ta\n2\tb" }), "Read 2 lines");
  assert.equal(resultLine({ name: "glob", status: "done", result: "a\nb\nc" }), "Found 3 files");
  assert.equal(resultLine({ name: "edit_file", status: "error", result: "Error: old_string not found in file" }), "Error: old_string not found in file");
});

test("historyToItems pairs tool calls with results", () => {
  const items = historyToItems([
    { role: "assistant", content: null, tool_calls: [{ id: "a", function: { name: "glob", arguments: "{}" } }] },
    { role: "tool", tool_call_id: "a", content: "x" },
  ]);
  assert.equal(items[0].status, "done");
});
