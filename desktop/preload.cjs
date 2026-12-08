// Runs in the page before it loads. Exposes only these three things to the UI.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("codify", {
  isDesktop: true,
  pickFolder: () => ipcRenderer.invoke("pick-folder"),
  saveApiKey: (key) => ipcRenderer.invoke("save-api-key", key),
});
