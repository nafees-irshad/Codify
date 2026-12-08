export function statusOf(result) {
  if (result.startsWith("Error:")) return "error";
  if (result.startsWith("The user denied")) return "denied";
  return "done";
}

// Turn saved messages into the display items the chat renders.
export function historyToItems(messages) {
  const items = [];
  for (const m of messages) {
    if (m.role === "user") {
      items.push({ kind: "user", text: m.content });
    } else if (m.role === "assistant") {
      if (m.content) items.push({ kind: "assistant", text: m.content });
      for (const c of m.tool_calls ?? []) {
        let args = {};
        try { args = JSON.parse(c.function.arguments || "{}"); } catch { /* keep empty */ }
        items.push({ kind: "tool", id: c.id, name: c.function.name, args, status: "interrupted", result: "" });
      }
    } else if (m.role === "tool") {
      const tool = items.find((i) => i.kind === "tool" && i.id === m.tool_call_id);
      if (tool) {
        tool.result = m.content ?? "";
        tool.status = statusOf(tool.result);
      }
    }
  }
  return items;
}
