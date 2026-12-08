import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api } from "../api.js";

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
};

export function AppProvider({ children }) {
  const [cfg, setCfg] = useState(null);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [favorites, setFavorites] = useState(() =>
    load("codify.favorites", []),
  );
  const [model, setModelState] = useState(() => load("codify.model", ""));
  const [error, setError] = useState("");

  // Refs let the stable callbacks below read the latest values.
  const projectRef = useRef(null);
  const modelRef = useRef("");
  projectRef.current = projectId;
  modelRef.current = model;

  const fail = useCallback((e) => setError(e?.message || String(e)), []);

  const refreshSessions = useCallback(async () => {
    const pid = projectRef.current;
    if (pid == null) return;
    try {
      setSessions(await api.sessions(pid));
    } catch (e) {
      fail(e);
    }
  }, [fail]);

  useEffect(() => {
    Promise.all([api.config(), api.projects()])
      .then(([c, p]) => {
        setCfg(c);
        setProjects(p);
        setModelState((m) => m || c.defaultModel);
        const last = load("codify.project", null);
        const start = p.find((x) => x.id === last) ?? p[0];
        if (start) setProjectId(start.id);
      })
      .catch(fail);
  }, [fail]);

  useEffect(() => {
    if (projectId == null) return;
    save("codify.project", projectId);
    setSessionId(null);
    api.sessions(projectId).then(setSessions).catch(fail);
  }, [projectId, fail]);

  const openProject = useCallback(
    async (path) => {
      setError("");
      try {
        let p;
        try {
          p = await api.createProject(path);
        } catch (e) {
          if (e.code !== "PATH_NOT_FOUND") throw e;
          if (
            !window.confirm(
              `This folder does not exist:\n${path}\n\nCreate it?`,
            )
          )
            return null;
          p = await api.createProject(path, true);
        }
        setProjects((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
        setProjectId(p.id);
        return p;
      } catch (e) {
        fail(e);
        return null;
      }
    },
    [fail],
  );

  // Desktop app only: native folder dialog.
  const browseFolder = useCallback(async () => {
    const dir = await window.codify?.pickFolder?.();
    return dir ? openProject(dir) : null;
  }, [openProject]);

  const reloadConfig = useCallback(
    () => api.config().then(setCfg).catch(fail),
    [fail],
  );

  const newSession = useCallback(async () => {
    setError("");
    try {
      const s = await api.createSession(projectRef.current, modelRef.current);
      setSessions((prev) => [s, ...prev]);
      setSessionId(s.id);
      return s;
    } catch (e) {
      fail(e);
      return null;
    }
  }, [fail]);

  const deleteSession = useCallback(
    async (id) => {
      if (!window.confirm("Delete this session and its history?")) return false;
      try {
        await api.deleteSession(id);
        setSessions((prev) => prev.filter((s) => s.id !== id));
        setSessionId((cur) => (cur === id ? null : cur));
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    },
    [fail],
  );

  const toggleFavorite = useCallback((id) => {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      save("codify.favorites", next);
      return next;
    });
  }, []);

  const setModel = useCallback((m) => {
    setModelState(m);
    save("codify.model", m);
  }, []);

  const value = useMemo(
    () => ({
      cfg,
      projects,
      projectId,
      sessions,
      sessionId,
      favorites,
      model,
      error,
      session: sessions.find((s) => s.id === sessionId) ?? null,
      project: projects.find((p) => p.id === projectId) ?? null,
      selectProject: setProjectId,
      selectSession: setSessionId,
      goHome: () => setSessionId(null),
      isDesktop: Boolean(window.codify?.isDesktop),
      openProject,
      browseFolder,
      reloadConfig,
      newSession,
      deleteSession,
      toggleFavorite,
      setModel,
      refreshSessions,
      clearError: () => setError(""),
    }),
    [
      cfg,
      projects,
      projectId,
      sessions,
      sessionId,
      favorites,
      model,
      error,
      openProject,
      browseFolder,
      reloadConfig,
      newSession,
      deleteSession,
      toggleFavorite,
      setModel,
      refreshSessions,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
