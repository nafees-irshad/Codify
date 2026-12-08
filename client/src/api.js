async function request(url, opts = {}) {
  const res = await fetch("/api" + url, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || res.statusText);
    err.code = data.code;
    throw err;
  }
  return data;
}

export const api = {
  config: () => request("/config"),
  projects: () => request("/projects"),
  createProject: (rootPath, create = false) =>
    request("/projects", {
      method: "POST",
      body: JSON.stringify({ rootPath, create }),
    }),
  sessions: (projectId) => request(`/sessions?projectId=${projectId}`),
  createSession: (projectId, model) =>
    request("/sessions", {
      method: "POST",
      body: JSON.stringify({ projectId, model: model || undefined }),
    }),
  deleteSession: (id) => request(`/sessions/${id}`, { method: "DELETE" }),
  history: (id) => request(`/sessions/${id}/messages`),
  approve: (id, allow) =>
    request(`/approvals/${id}`, {
      method: "POST",
      body: JSON.stringify({ allow }),
    }),
};

// POST a message and read the server-sent events from the response body.
export async function streamMessage(sessionId, content, onEvent, signal) {
  const res = await fetch(`/api/sessions/${sessionId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
    signal,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || res.statusText);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const type = /^event: (.*)$/m.exec(chunk)?.[1];
      const raw = /^data: (.*)$/m.exec(chunk)?.[1];
      if (type) onEvent(type, raw ? JSON.parse(raw) : {});
    }
  }
}
