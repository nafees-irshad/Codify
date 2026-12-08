import { useState } from "react";
import { Icon } from "../icons.jsx";
import Composer from "./Composer.jsx";
import { useApp } from "../store/AppContext.jsx";
import { useChat } from "../store/ChatContext.jsx";

const SUGGESTIONS = [
  {
    icon: "search",
    title: "Explain this project",
    sub: "Structure, entry points and how to run it",
    prompt:
      "Explore this project and explain its structure, entry points and how to run it.",
  },
  {
    icon: "alert",
    title: "Find likely bugs",
    sub: "Review the code for risky spots",
    prompt:
      "Review this codebase for bugs and risky code. List the top issues with file and line references.",
  },
  {
    icon: "doc",
    title: "Write tests",
    sub: "Cover the most important untested code",
    prompt:
      "Find untested code in this project and add tests for the most important parts.",
  },
];

export default function EmptyState() {
  const { project, model, isDesktop, openProject, browseFolder, newSession } =
    useApp();
  const { send } = useChat();
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(text) {
    if (busy) return;
    setBusy(true);
    const s = await newSession();
    if (s) send(s.id, text);
    setBusy(false);
  }

  if (!project) {
    return (
      <div className="empty">
        <h1>Open a project to begin</h1>
        <p className="sub">
          Choose the folder the agent is allowed to read and change.
        </p>
        <div className="open-card">
          <Icon name="folder" size={20} />
          <input
            value={path}
            placeholder="C:/work/my-project"
            onChange={(e) => setPath(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && path.trim()) openProject(path.trim());
            }}
          />
          <button
            className="btn primary"
            disabled={!path.trim()}
            onClick={() => openProject(path.trim())}
          >
            Open
          </button>
          {isDesktop && (
            <button className="btn" onClick={browseFolder}>
              Browse…
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="empty">
      <h1>What should we build next?</h1>
      <p className="sub">
        Working in <strong>{project.name}</strong>. Codify reads, edits and
        tests your code, and asks before it acts.
      </p>
      <div className="empty-composer">
        <Composer
          autoFocus
          disabled={busy}
          model={model}
          placeholder="Ask Codify to work on your project"
          onSend={start}
        />
      </div>
      <div className="suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.title}
            className="suggestion"
            disabled={busy}
            onClick={() => start(s.prompt)}
          >
            <span className="s-icon">
              <Icon name={s.icon} size={18} />
            </span>
            <span className="s-title">{s.title}</span>
            <span className="s-sub">{s.sub}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
