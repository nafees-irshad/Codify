import fs from "node:fs";
import path from "node:path";

const estimate = (m) => Math.ceil(JSON.stringify(m).length / 4);

export function windowMessages(messages, budget) {
  let total = 0;
  let start = messages.length;
  while (start > 0 && total + estimate(messages[start - 1]) <= budget) {
    start--;
    total += estimate(messages[start]);
  }
  while (start < messages.length && messages[start].role !== "user") start++;
  if (start >= messages.length) {
    const lastUser = messages.map((m) => m.role).lastIndexOf("user");
    start = Math.max(0, lastUser);
  }
  return messages.slice(start);
}

export class ContextService {
  constructor({ tokenBudget = 24000 } = {}) {
    this.tokenBudget = tokenBudget;
  }

  systemPrompt(root) {
    const shell =
      process.platform === "win32"
        ? "Windows cmd.exe (use dir and type, not ls and cat)"
        : "a POSIX shell";
    let text = [
      `You are Codify, a coding agent working inside this project folder: ${root}`,
      `Operating system: ${process.platform}. run_command uses ${shell}.`,
      ``,
      `Rules:`,
      `- When asked to create or change a file, do it with the tools. Never just paste the code into the chat.`,
      `- To create a file, call write_file with the complete file content. Missing parent folders are created for you.`,
      `- Read a file before editing it. Prefer edit_file with a small unique old_string; use write_file only for new files or full rewrites.`,
      `- Use glob and grep to explore. Use run_command only for tests, builds or git.`,
      `- Paths are relative to the project root. Never touch files outside it.`,
      `- When done, reply briefly with what you created or changed.`,
    ].join("\n");
    const notes = path.join(root, "AGENTS.md");
    if (fs.existsSync(notes)) {
      text += `\n\nProject notes (AGENTS.md):\n${fs.readFileSync(notes, "utf8").slice(0, 8000)}`;
    }
    return { role: "system", content: text };
  }

  build({ project, messages }) {
    const recentFrom = Math.max(0, messages.length - 8);
    const shrunk = messages.map((m, i) =>
      m.role === "tool" && i < recentFrom && (m.content?.length ?? 0) > 500
        ? {
            ...m,
            content: "[old tool output omitted; call the tool again if needed]",
          }
        : m,
    );
    const windowed = windowMessages(shrunk, this.tokenBudget).map(
      ({ id, ...rest }) => rest,
    );
    return [this.systemPrompt(project.root_path), ...windowed];
  }
}
