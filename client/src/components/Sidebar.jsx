import { useMemo, useState } from "react";
import { Icon } from "../icons.jsx";
import { groupSessions } from "../format.js";
import { useApp } from "../store/AppContext.jsx";
import { useChat } from "../store/ChatContext.jsx";
import Settings from "./Settings.jsx";

export default function Sidebar() {
  const app = useApp();
  const { chats, discard } = useChat();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [path, setPath] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  const groups = useMemo(
    () => groupSessions(app.sessions, app.favorites, query),
    [app.sessions, app.favorites, query],
  );

  async function addProject() {
    const p = path.trim();
    if (!p) return;
    if (await app.openProject(p)) {
      setPath("");
      setAdding(false);
    }
  }

  async function remove(id) {
    if (await app.deleteSession(id)) discard(id);
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">C</span>Codify
      </div>

      <button className="new-btn" onClick={app.goHome}>
        <Icon name="plus" size={16} /> New session
      </button>

      <div className="search">
        <Icon name="search" size={16} />
        <input
          value={query}
          placeholder="Search sessions"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="section-label">Project</div>
      <div className="project">
        <select
          value={app.projectId ?? ""}
          onChange={(e) => app.selectProject(Number(e.target.value))}
          title={app.project?.root_path}
        >
          {app.projects.length === 0 && (
            <option value="">No project yet</option>
          )}
          {app.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          className="mini"
          title="Open another folder"
          onClick={() => setAdding(!adding)}
        >
          <Icon name="folder" size={16} />
        </button>
      </div>
      {adding && (
        <div className="project-add">
          <input
            value={path}
            placeholder="C:/work/other-project"
            onChange={(e) => setPath(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addProject();
            }}
          />
          <button className="btn" onClick={addProject}>
            Open
          </button>
          {app.isDesktop && (
            <button className="btn" onClick={app.browseFolder}>
              Browse…
            </button>
          )}
        </div>
      )}

      <div className="session-scroll">
        {app.sessions.length === 0 && (
          <div className="muted pad">No sessions yet</div>
        )}
        {groups.map((g) => (
          <div key={g.label}>
            <div className="section-label">{g.label}</div>
            {g.items.map((s) => {
              const fav = app.favorites.includes(s.id);
              const running = chats[s.id]?.running;
              return (
                <div
                  key={s.id}
                  className={`session ${s.id === app.sessionId ? "active" : ""}`}
                >
                  <button
                    className="session-main"
                    title={s.title}
                    onClick={() => app.selectSession(s.id)}
                  >
                    {running ? (
                      <Icon name="spinner" size={16} className="spin ic-blue" />
                    ) : (
                      <Icon name="chat" size={16} />
                    )}
                    <span className="session-title">{s.title}</span>
                  </button>
                  <button
                    className={`mini hover-only ${fav ? "on" : ""}`}
                    title="Favourite"
                    onClick={() => app.toggleFavorite(s.id)}
                  >
                    <Icon
                      name="star"
                      size={15}
                      fill={fav ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    className="mini hover-only"
                    title="Delete"
                    onClick={() => remove(s.id)}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sidebar-foot">
        <label>Model for new sessions</label>
        <input
          value={app.model}
          onChange={(e) => app.setModel(e.target.value)}
        />
        {app.isDesktop && (
          <button
            className="btn settings-btn"
            onClick={() => setShowSettings(true)}
          >
            API key {app.cfg && !app.cfg.hasApiKey ? "(not set)" : ""}
          </button>
        )}
      </div>
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
    </aside>
  );
}
