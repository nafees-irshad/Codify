export const EMPTY_CHAT = { items: [], running: false, loaded: false };

// State shape: { [sessionId]: { items, running, loaded } }
export function chatReducer(state, a) {
  if (a.type === "remove") {
    const { [a.sid]: _dropped, ...rest } = state;
    return rest;
  }
  const cur = state[a.sid] ?? EMPTY_CHAT;
  const set = (patch) => ({ ...state, [a.sid]: { ...cur, ...patch } });

  switch (a.type) {
    case "start":
      return set({ loaded: true, running: true });
    case "loaded":
      return cur.loaded ? state : set({ items: a.items, loaded: true });
    case "push":
      return set({ items: [...cur.items, a.item] });
    case "patchTool":
      return set({ items: cur.items.map((i) => (i.kind === "tool" && i.id === a.id ? { ...i, ...a.patch } : i)) });
    case "attachApproval": {
      const idx = cur.items.findLastIndex(
        (i) => i.kind === "tool" && i.name === a.name && i.status === "running" && !i.approvalId
      );
      if (idx < 0) return state;
      const items = [...cur.items];
      items[idx] = { ...items[idx], approvalId: a.approvalId };
      return set({ items });
    }
    case "clearApproval":
      return set({ items: cur.items.map((i) => (i.approvalId === a.approvalId ? { ...i, approvalId: null } : i)) });
    case "finish":
      return set({
        running: false,
        items: cur.items.map((i) =>
          i.kind === "tool" && i.status === "running"
            ? { ...i, status: "interrupted", approvalId: null, endedAt: Date.now() }
            : i
        ),
      });
    default:
      return state;
  }
}
