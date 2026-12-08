import { createContext, useCallback, useContext, useMemo, useReducer, useRef } from "react";
import { api, streamMessage } from "../api.js";
import { historyToItems } from "../history.js";
import { chatReducer, EMPTY_CHAT } from "./chatReducer.js";
import { useApp } from "./AppContext.jsx";

const ChatContext = createContext(null);
export const useChat = () => useContext(ChatContext);
export { EMPTY_CHAT };

export function ChatProvider({ children }) {
  const { refreshSessions } = useApp();
  const [chats, dispatch] = useReducer(chatReducer, {});
  const controllers = useRef({}); // sessionId -> AbortController of the running stream

  const loadHistory = useCallback(async (sid) => {
    try {
      dispatch({ type: "loaded", sid, items: historyToItems(await api.history(sid)) });
    } catch (e) {
      dispatch({ type: "loaded", sid, items: [{ kind: "error", text: e.message }] });
    }
  }, []);

  const send = useCallback(async (sid, text) => {
    if (controllers.current[sid]) return;
    const ctrl = new AbortController();
    controllers.current[sid] = ctrl;
    dispatch({ type: "start", sid });
    dispatch({ type: "push", sid, item: { kind: "user", text } });

    let first = true;
    const onEvent = (type, d) => {
      if (first) { first = false; refreshSessions(); } // the server titles the session on the first message
      if (type === "assistant") {
        dispatch({ type: "push", sid, item: { kind: "assistant", text: d.text } });
      } else if (type === "tool_call") {
        dispatch({
          type: "push", sid,
          item: { kind: "tool", id: d.id, name: d.name, args: d.args, status: "running", result: "", startedAt: Date.now() },
        });
      } else if (type === "approval_required") {
        dispatch({ type: "attachApproval", sid, name: d.name, approvalId: d.id });
      } else if (type === "tool_result") {
        dispatch({
          type: "patchTool", sid, id: d.id,
          patch: { status: d.status, result: d.result, approvalId: null, endedAt: Date.now() },
        });
      } else if (type === "error") {
        dispatch({ type: "push", sid, item: { kind: "error", text: d.message } });
      }
    };

    try {
      await streamMessage(sid, text, onEvent, ctrl.signal);
    } catch (e) {
      if (e.name !== "AbortError") dispatch({ type: "push", sid, item: { kind: "error", text: e.message } });
    } finally {
      delete controllers.current[sid];
      dispatch({ type: "finish", sid });
      refreshSessions();
    }
  }, [refreshSessions]);

  const stop = useCallback((sid) => controllers.current[sid]?.abort(), []);

  const approve = useCallback(async (sid, approvalId, allow) => {
    try {
      await api.approve(approvalId, allow);
      dispatch({ type: "clearApproval", sid, approvalId });
    } catch (e) {
      dispatch({ type: "push", sid, item: { kind: "error", text: e.message } });
    }
  }, []);

  const discard = useCallback((sid) => {
    controllers.current[sid]?.abort();
    dispatch({ type: "remove", sid });
  }, []);

  const value = useMemo(
    () => ({ chats, send, stop, approve, loadHistory, discard }),
    [chats, send, stop, approve, loadHistory, discard]
  );
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
