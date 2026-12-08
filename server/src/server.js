import { config } from "./config/index.js";
import { startServer } from "./bootstrap.js";

const { port } = await startServer();
console.log(`Agent running at http://127.0.0.1:${port}`);
console.log(`Database: ${config.dbPath}`);
if (!config.apiKey) console.warn("Warning: OPENROUTER_API_KEY is not set");
