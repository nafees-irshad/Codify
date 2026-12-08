import { useState } from "react";
import { Icon } from "../icons.jsx";
import DiffView from "./DiffView.jsx";
import { formatArgs, resultLine } from "../format.js";

const PILL = {
  running: "RUNNING",
  waiting: "NEEDS APPROVAL",
  done: "DONE",
  error: "ERROR",
  denied: "DENIED",
  interrupted: "NO RESULT",
};

function StatusIcon({ status }) {
  if (status === "running") return <Icon name="spinner" className="spin ic-blue" />;
  if (status === "waiting") return <Icon name="clock" className="ic-amber" />;
  if (status === "done") return <Icon name="checkCircle" className="ic-green" />;
  if (status === "error" || status === "denied") return <Icon name="xCircle" className="ic-red" />;
  return <Icon name="dot" className="ic-muted" />;
}

function Preview({ item }) {
  const a = item.args || {};
  if (item.name === "edit_file") return <DiffView oldText={a.old_string} newText={a.new_string} />;
  if (item.name === "write_file") return <DiffView oldText="" newText={a.content} />;
  if (item.name === "run_command") return <pre className="cmd">$ {a.command}</pre>;
  return null;
}

export default function ToolCard({ item, onApprove }) {
  const [open, setOpen] = useState(false);
  const waiting = Boolean(item.approvalId);
  const status = waiting ? "waiting" : item.status;
  const expanded = waiting || open;
  const line = resultLine(item);

  return (
    <div className={`tool ${status}`}>
      <button className="tool-head" onClick={() => !waiting && setOpen(!open)}>
        <StatusIcon status={status} />
        <span className="tool-name">{item.name}</span>
        <span className="spacer" />
        <span className={`status-pill ${status}`}>{PILL[status]}</span>
        {!waiting && <Icon name="chevron" size={16} className={`chev ${expanded ? "up" : ""}`} />}
      </button>

      <div className="tool-summary">
        <div className="args">{formatArgs(item.args)}</div>
        {line && !waiting && <div className={`result-line ${item.status}`}>→ {line}</div>}
      </div>

      {expanded && (
        <div className="tool-detail">
          <Preview item={item} />
          {!waiting && item.result && <pre className="out">{item.result}</pre>}
          {waiting && (
            <div className="approval-actions">
              <button className="btn primary" onClick={() => onApprove(item.approvalId, true)}>Allow</button>
              <button className="btn" onClick={() => onApprove(item.approvalId, false)}>Deny</button>
              <span className="muted">The agent is paused until you choose.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
