import fs from "node:fs";
import path from "node:path";
import { resolveInside } from "./pathGuard.js";

export default {
  name: "write_file",
  description: "Create a new file or overwrite an existing one with the given content. Prefer edit_file for small changes.",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string", description: "Path relative to the project root" },
      content: { type: "string" },
    },
    required: ["path", "content"],
  },
  needsApproval: true,
  run({ path: p, content }, { root }) {
    const abs = resolveInside(root, p);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, "utf8");
    return `Wrote ${Buffer.byteLength(content)} bytes to ${p}`;
  },
};
