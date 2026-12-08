import { useState } from "react";
import { useApp } from "../store/AppContext.jsx";

// Desktop app only: stores the OpenRouter key encrypted by the OS.
export default function Settings({ onClose }) {
  const { cfg, reloadConfig } = useApp();
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      await window.codify.saveApiKey(key.trim());
      setKey("");
      await reloadConfig();
      setMsg("Saved.");
    } catch (e) {
      setMsg(e.message || "Could not save the key");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>
        <label>OpenRouter API key</label>
        <input
          type="password"
          value={key}
          autoFocus
          placeholder={
            cfg?.hasApiKey
              ? "A key is saved. Enter a new one to replace it."
              : "sk-or-..."
          }
          onChange={(e) => setKey(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && key.trim()) save();
          }}
        />
        <p className="muted">
          Stored encrypted with your operating system account. It never leaves
          this computer except in requests to OpenRouter.
        </p>
        {msg && <p className="muted">{msg}</p>}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>
            Close
          </button>
          <button
            className="btn primary"
            disabled={!key.trim() || busy}
            onClick={save}
          >
            Save key
          </button>
        </div>
      </div>
    </div>
  );
}
