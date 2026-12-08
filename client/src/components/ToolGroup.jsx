import { useState } from "react";
import { Icon } from "../icons.jsx";
import ToolCard from "./ToolCard.jsx";

export default function ToolGroup({ tools, onApprove }) {
  const [open, setOpen] = useState(null); // null = decide automatically
  const active = tools.some((t) => t.status === "running" || t.approvalId);
  const failed = tools.some((t) => t.status === "error");
  const expanded = open ?? (active || failed);

  const count = `${tools.length} tool call${tools.length === 1 ? "" : "s"}`;
  let label = count;
  if (active) {
    label = `Working · ${count}`;
  } else if (tools.every((t) => t.endedAt) && tools[0].startedAt) {
    const secs = Math.max(1, Math.round((Math.max(...tools.map((t) => t.endedAt)) - tools[0].startedAt) / 1000));
    label = `Worked for ${secs} s · ${count}`;
  }

  return (
    <div className="tool-group">
      <button className="group-head" onClick={() => setOpen(!expanded)}>
        <span>{label}</span>
        <Icon name="chevron" size={16} className={`chev ${expanded ? "up" : ""}`} />
      </button>
      {expanded && (
        <div className="group-body">
          {tools.map((t, i) => (
            <ToolCard key={t.id ?? i} item={t} onApprove={onApprove} />
          ))}
        </div>
      )}
    </div>
  );
}
