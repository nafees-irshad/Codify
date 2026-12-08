import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRouter } from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const webDist = path.join(root, "..", "client", "dist");
const staticDir = fs.existsSync(path.join(webDist, "index.html"))
  ? webDist
  : path.join(root, "public");

export function createApp(deps) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(express.static(staticDir));
  app.use("/api", buildRouter(deps));
  app.use(errorHandler);
  return app;
}
