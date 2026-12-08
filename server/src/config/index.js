import envPaths from "env-paths";
import path from "node:path";
import fs from "node:fs";

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : envPaths("agent-cli", { suffix: "" }).data;
fs.mkdirSync(dataDir, { recursive: true });

export const config = {
  port: Number(process.env.PORT || 3000),
  apiKey: process.env.OPENROUTER_API_KEY || "",
  defaultModel: process.env.DEFAULT_MODEL || "anthropic/claude-sonnet-4.5",
  dataDir,
  dbPath: path.join(dataDir, "agent.db"),
  maxSteps: 25,
  contextTokenBudget: 24000,
};
