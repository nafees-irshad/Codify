import { exec } from "node:child_process";
import fs from "node:fs";

export default {
  name: "run_command",
  description: "Run a shell command in the project root (tests, git, build). 60 second timeout.",
  parameters: {
    type: "object",
    properties: { command: { type: "string" } },
    required: ["command"],
  },
  needsApproval: true,
  run({ command }, { root }) {
    return new Promise((resolve) => {
      exec(
        command,
        { cwd: fs.realpathSync(root), timeout: 60_000, maxBuffer: 1024 * 1024, windowsHide: true },
        (err, stdout, stderr) => {
          const code = err ? (typeof err.code === "number" ? err.code : 1) : 0;
          const text = `exit code: ${code}\n${stdout}${stderr ? `\n[stderr]\n${stderr}` : ""}`;
          resolve(text.length > 20000 ? text.slice(0, 20000) + "\n[output truncated]" : text);
        }
      );
    });
  },
};
