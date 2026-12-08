import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Icon } from "../icons.jsx";

export function UserMessage({ text }) {
  return <div className="msg-user">{text}</div>;
}

export function AssistantMessage({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable */ }
  };
  return (
    <div className="msg-assistant">
      <div className="md"><ReactMarkdown>{text}</ReactMarkdown></div>
      <div className="msg-actions">
        <button className="mini" onClick={copy} title="Copy">
          <Icon name={copied ? "check" : "copy"} size={16} />
        </button>
      </div>
    </div>
  );
}

export function ErrorMessage({ text }) {
  return (
    <div className="msg-error">
      <Icon name="alert" size={16} />
      <span>{text}</span>
    </div>
  );
}
