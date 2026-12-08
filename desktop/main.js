import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  safeStorage,
  shell,
} from "electron";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const dev = process.argv.includes("--dev"); // --dev: UI from Vite (5173), API on 3000
const PROD_PORT = 47831; // fixed so the UI keeps its saved settings between launches

let win = null;
let backend = null;

// ---- API key storage (encrypted with the OS account when available) ----
const settingsFile = () => path.join(app.getPath("userData"), "settings.json");

function readKey() {
  try {
    const s = JSON.parse(fs.readFileSync(settingsFile(), "utf8"));
    if (!s.apiKey) return "";
    return s.encrypted
      ? safeStorage.decryptString(Buffer.from(s.apiKey, "base64"))
      : s.apiKey;
  } catch {
    return "";
  }
}

function writeKey(key) {
  const encrypted = safeStorage.isEncryptionAvailable();
  const apiKey = encrypted
    ? safeStorage.encryptString(key).toString("base64")
    : key;
  fs.mkdirSync(app.getPath("userData"), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify({ apiKey, encrypted }));
}

// ---- backend (the Express server runs inside this process) ----
async function startBackend() {
  process.env.DATA_DIR = app.getPath("userData");
  const key = readKey();
  if (key) process.env.OPENROUTER_API_KEY = key;

  const entry = pathToFileURL(
    path.join(root, "server", "src", "bootstrap.js"),
  ).href;
  const { startServer } = await import(entry);

  if (dev) return startServer({ port: 3000 });
  try {
    return await startServer({ port: PROD_PORT });
  } catch (e) {
    if (e.code !== "EADDRINUSE") throw e;
    return startServer({ port: 0 });
  }
}

function createWindow(url) {
  win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    title: "Codify",
    backgroundColor: "#ffffff",
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const origin = new URL(url).origin;
  const openExternal = (target) => {
    if (/^https?:\/\//.test(target)) shell.openExternal(target);
  };
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    openExternal(target);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, target) => {
    if (!target.startsWith(origin)) {
      e.preventDefault();
      openExternal(target);
    }
  });
  win.on("closed", () => {
    win = null;
  });
  win.loadURL(url);
}

function registerIpc() {
  ipcMain.handle("pick-folder", async () => {
    const r = await dialog.showOpenDialog(win, {
      title: "Choose a project folder",
      properties: ["openDirectory", "createDirectory"],
    });
    return r.canceled ? null : r.filePaths[0];
  });

  ipcMain.handle("save-api-key", async (_event, key) => {
    if (typeof key !== "string" || !key.trim()) throw new Error("Enter a key");
    writeKey(key.trim());
    backend.llm.apiKey = key.trim(); // takes effect immediately, no restart
    return true;
  });
}

async function launch() {
  try {
    registerIpc();
    backend = await startBackend();
    createWindow(
      dev ? "http://localhost:5190" : `http://127.0.0.1:${backend.port}`,
    );
  } catch (e) {
    dialog.showErrorBox("Codify could not start", String(e?.stack || e));
    app.quit();
  }
}

app.setAppUserModelId("com.codify.app");

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(launch);
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    backend?.close();
  });
}
