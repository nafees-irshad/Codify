import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resolveInside } from "../src/tools/pathGuard.js";
import { allTools } from "../src/tools/index.js";

const tool = (n) => allTools.find((t) => t.name === n);
let root, outside;

before(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "agent-root-")));
  outside = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "agent-out-")));
  fs.writeFileSync(path.join(root, "a.txt"), "hello\nworld\nhello\n");
  fs.writeFileSync(path.join(root, ".env"), "SECRET=1");
  fs.mkdirSync(path.join(root, "src"));
  fs.writeFileSync(path.join(root, "src", "x.js"), "const answer = 42;\n");
});
after(() => {
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(outside, { recursive: true, force: true });
});

test("pathGuard blocks traversal and absolute paths outside", () => {
  assert.throws(() => resolveInside(root, "../etc/passwd"), /outside/);
  assert.throws(() => resolveInside(root, outside), /outside/);
  assert.equal(resolveInside(root, "src/x.js"), path.join(root, "src", "x.js"));
});

test("pathGuard blocks .env and .git", () => {
  assert.throws(() => resolveInside(root, ".env"), /\.env/);
  assert.throws(() => resolveInside(root, ".git/config"), /\.git/);
});

test("pathGuard blocks symlink escape", (t) => {
  try { fs.symlinkSync(outside, path.join(root, "link")); } catch { return t.skip("symlinks unavailable"); }
  assert.throws(() => resolveInside(root, "link/file.txt"), /symlink/);
});

test("edit_file requires a unique match", () => {
  const ctx = { root };
  assert.throws(() => tool("edit_file").run({ path: "a.txt", old_string: "hello", new_string: "x" }, ctx), /2 times/);
  assert.throws(() => tool("edit_file").run({ path: "a.txt", old_string: "nope", new_string: "x" }, ctx), /not found/);
  tool("edit_file").run({ path: "a.txt", old_string: "world", new_string: "there $& end" }, ctx);
  assert.match(fs.readFileSync(path.join(root, "a.txt"), "utf8"), /there \$& end/);
});

test("write_file creates folders, read_file numbers lines", () => {
  const ctx = { root };
  tool("write_file").run({ path: "deep/dir/n.txt", content: "one\ntwo" }, ctx);
  assert.equal(tool("read_file").run({ path: "deep/dir/n.txt" }, ctx), "1\tone\n2\ttwo");
});

test("glob and grep find files and skip .env", () => {
  const ctx = { root };
  assert.match(tool("glob").run({ pattern: "*.js" }, ctx), /src\/x\.js/);
  assert.match(tool("grep").run({ pattern: "answer" }, ctx), /src\/x\.js:1:/);
  assert.equal(tool("grep").run({ pattern: "SECRET" }, ctx), "No matches");
});

test("run_command runs in the project root", async () => {
  const out = await tool("run_command").run({ command: "node -e \"console.log(process.cwd())\"" }, { root });
  assert.match(out, /exit code: 0/);
  assert.ok(out.includes(path.basename(root)));
});
