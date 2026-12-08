import fs from "node:fs";
import { resolveInside } from "./pathGuard.js";

export default {
  name: "read_file",
  description: "Read a text file from the project. Output has line numbers prefixed with a tab; the numbers are not part of the file.",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string", description: "Path relative to the project root" },
      offset: { type: "integer", description: "1-based first line (default 1)" },
      limit: { type: "integer", description: "Max lines (default 400)" },
    },
    required: ["path"],
  },
  needsApproval: false,
  run({ path: p, offset = 1, limit = 400 }, { root }) {
    const abs = resolveInside(root, p);
    const st = fs.statSync(abs);
    if (!st.isFile()) throw new Error("Not a file");
    if (st.size > 1_000_000) throw new Error("File is larger than 1 MB");
    const lines = fs.readFileSync(abs, "utf8").split("\n");
    const start = Math.max(1, offset);
    const slice = lines.slice(start - 1, start - 1 + limit);
    let out = slice.map((l, i) => `${start + i}\t${l}`).join("\n");
    if (start - 1 + limit < lines.length) out += `\n[truncated, file has ${lines.length} lines]`;
    return out;
  },
};
