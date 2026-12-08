import fs from "node:fs";
import { resolveInside } from "./pathGuard.js";

export default {
  name: "edit_file",
  description: "Replace one exact occurrence of old_string with new_string in a file. Fails if old_string is missing or appears more than once, so include enough surrounding context to make it unique.",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string" },
      old_string: { type: "string" },
      new_string: { type: "string" },
    },
    required: ["path", "old_string", "new_string"],
  },
  needsApproval: true,
  run({ path: p, old_string, new_string }, { root }) {
    if (!old_string) throw new Error("old_string must not be empty");
    const abs = resolveInside(root, p);
    const text = fs.readFileSync(abs, "utf8");
    const count = text.split(old_string).length - 1;
    if (count === 0) throw new Error("old_string not found in file");
    if (count > 1) throw new Error(`old_string found ${count} times; add more context so it is unique`);
    fs.writeFileSync(abs, text.replace(old_string, () => new_string), "utf8");
    return `Edited ${p}`;
  },
};
