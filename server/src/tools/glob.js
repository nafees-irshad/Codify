import { walk, globToRegex } from "./walk.js";
import { resolveInside, toRel } from "./pathGuard.js";

export default {
  name: "glob",
  description: "Find files by glob pattern, e.g. 'src/**/*.js' or '*.json'. A pattern without '/' matches at any depth.",
  parameters: {
    type: "object",
    properties: { pattern: { type: "string" } },
    required: ["pattern"],
  },
  needsApproval: false,
  run({ pattern }, { root }) {
    const base = resolveInside(root, ".");
    const re = globToRegex(pattern.includes("/") ? pattern : "**/" + pattern);
    const hits = [];
    for (const f of walk(base)) {
      const rel = toRel(root, f);
      if (re.test(rel)) hits.push(rel);
      if (hits.length >= 200) break;
    }
    return hits.length ? hits.join("\n") : "No files matched";
  },
};
