import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../icons.jsx";
import { shortModel } from "../format.js";

export default function Composer({ onSend, onStop, running = false, disabled = false, placeholder, model, autoFocus }) {
  const [text, setText] = useState("");
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [text]);

  const submit = () => {
    const t = text.trim();
    if (!t || running || disabled) return;
    onSend(t);
    setText("");
  };

  return (
    <div className={`composer ${disabled ? "disabled" : ""}`}>
      <textarea
        ref={ref}
        rows={1}
        value={text}
        disabled={disabled}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
        }}
      />
      <div className="composer-row">
        {model && <span className="pill" title={model}>{shortModel(model)}</span>}
        <span className="spacer" />
        {running ? (
          <button className="send" onClick={onStop} title="Stop">
            <Icon name="stop" size={14} fill="currentColor" />
          </button>
        ) : (
          <button className="send" onClick={submit} disabled={!text.trim() || disabled} title="Send">
            <Icon name="arrowUp" size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
