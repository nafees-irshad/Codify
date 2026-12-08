import fs from "node:fs";
import { walk, globToRegex } from "./walk.js";
import { resolveInside, toRel } from "./pathGuard.js";

export default {
  name: "grep",
  description: "Search file contents with a JavaScript regular expression. Optionally limit files with a glob. Returns path:line:text.",
  parameters: {
    type: "object",
    properties: {
      pattern: { type: "string", description: "Regular expression" },
      glob: { type: "string", description: "Optional file glob, e.g. '*.js'" },
    },
    required: ["pattern"],
  },
  needsApproval: false,
  run({ pattern, glob }, { root }) {
    const base = resolveInside(root, ".");
    const re = new RegExp(pattern);
    const fileRe = glob ? globToRegex(glob.includes("/") ? glob : "**/" + glob) : null;
    const out = [];
    for (const f of walk(base)) {
      const rel = toRel(root, f);
      if (fileRe && !fileRe.test(rel)) continue;
      if (fs.statSync(f).size > 1_000_000) continue;
      const buf = fs.readFileSync(f);
      if (buf.subarray(0, 1000).includes(0)) continue;
      const lines = buf.toString("utf8").split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (re.test(lines[i])) out.push(`${rel}:${i + 1}:${lines[i].slice(0, 200)}`);
        if (out.length >= 100) return out.join("\n") + "\n[stopped at 100 matches]";
      }
    }
    return out.length ? out.join("\n") : "No matches";
  },
};
