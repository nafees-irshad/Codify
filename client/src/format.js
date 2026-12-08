export const shortModel = (m = "") => m.split("/").pop();

const clip = (s, n) => (s.length > n ? s.slice(0, n) + "…" : s);

// { path: "app.js", old_string: "function…" }
export function formatArgs(args = {}) {
  const parts = Object.entries(args).map(([k, v]) => {
    const text = typeof v === "string" ? JSON.stringify(clip(v.replace(/\s+/g, " "), 48)) : JSON.stringify(v);
    return `${k}: ${text}`;
  });
  return parts.length ? `{ ${parts.join(", ")} }` : "{ }";
}

const lineCount = (s) => (s ? s.split("\n").filter(Boolean).length : 0);

// One short line describing what a tool returned.
export function resultLine(item) {
  const r = item.result || "";
  if (!r) return "";
  if (item.status === "done") {
    if (item.name === "read_file") return `Read ${lineCount(r.replace(/\n\[truncated.*$/s, ""))} lines`;
    if (item.name === "glob") return r === "No files matched" ? r : `Found ${lineCount(r)} files`;
    if (item.name === "grep") return r === "No matches" ? r : `Found ${lineCount(r.replace(/\n\[stopped.*$/s, ""))} matches`;
  }
  return clip(r.split("\n").find((l) => l.trim()) || "", 140);
}

// Merge consecutive tool items into one "Worked for ..." group.
export function groupItems(items) {
  const out = [];
  let group = null;
  for (const it of items) {
    if (it.kind === "tool") {
      if (!group) {
        group = { kind: "toolgroup", tools: [] };
        out.push(group);
      }
      group.tools.push(it);
    } else {
      group = null;
      out.push(it);
    }
  }
  return out;
}

// Sidebar sections: Favourites, Today, Last 7 days, Older.
export function groupSessions(sessions, favorites, query = "") {
  const q = query.trim().toLowerCase();
  const list = q ? sessions.filter((s) => s.title.toLowerCase().includes(q)) : sessions;
  const groups = [
    { label: "Favourites", items: [] },
    { label: "Today", items: [] },
    { label: "Last 7 days", items: [] },
    { label: "Older", items: [] },
  ];
  const day = 86_400_000;
  const now = Date.now();
  for (const s of list) {
    if (favorites.includes(s.id)) { groups[0].items.push(s); continue; }
    const age = now - Date.parse(String(s.updated_at).replace(" ", "T") + "Z");
    (age < day ? groups[1] : age < 7 * day ? groups[2] : groups[3]).items.push(s);
  }
  return groups.filter((g) => g.items.length);
}
