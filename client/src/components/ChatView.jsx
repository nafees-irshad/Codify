import { useEffect, useRef } from "react";
import Composer from "./Composer.jsx";
import ToolGroup from "./ToolGroup.jsx";
import { UserMessage, AssistantMessage, ErrorMessage } from "./Messages.jsx";
import { groupItems } from "../format.js";
import { useApp } from "../store/AppContext.jsx";
import { useChat, EMPTY_CHAT } from "../store/ChatContext.jsx";

export default function ChatView() {
  const { session, project } = useApp();
  const { chats, send, stop, approve, loadHistory } = useChat();
  const chat = chats[session.id] ?? EMPTY_CHAT;

  const logRef = useRef(null);
  const stick = useRef(true);

  useEffect(() => {
    if (!chat.loaded) loadHistory(session.id);
  }, [session.id, chat.loaded, loadHistory]);

  useEffect(() => {
    if (stick.current) logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [chat.items, chat.running]);

  const onScroll = () => {
    const el = logRef.current;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  };

  const blocks = groupItems(chat.items);

  return (
    <div className="chat">
      <header className="chat-head">
        <div className="chat-title">{session.title}</div>
        {project && <div className="muted">{project.root_path}</div>}
      </header>

      <div className="chat-log" ref={logRef} onScroll={onScroll}>
        <div className="chat-col">
          {!chat.loaded && <div className="muted">Loading…</div>}
          {blocks.map((b, i) => {
            if (b.kind === "user") return <UserMessage key={i} text={b.text} />;
            if (b.kind === "assistant") return <AssistantMessage key={i} text={b.text} />;
            if (b.kind === "toolgroup")
              return <ToolGroup key={i} tools={b.tools} onApprove={(id, allow) => approve(session.id, id, allow)} />;
            return <ErrorMessage key={i} text={b.text} />;
          })}
        </div>
      </div>

      <div className="chat-foot">
        <div className="chat-col">
          <Composer
            running={chat.running}
            model={session.model}
            placeholder="Ask a follow-up"
            onStop={() => stop(session.id)}
            onSend={(t) => { stick.current = true; send(session.id, t); }}
          />
        </div>
      </div>
    </div>
  );
}
