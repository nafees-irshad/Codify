import { AppProvider, useApp } from "./store/AppContext.jsx";
import { ChatProvider } from "./store/ChatContext.jsx";
import Sidebar from "./components/Sidebar.jsx";
import ChatView from "./components/ChatView.jsx";
import EmptyState from "./components/EmptyState.jsx";

function Shell() {
  const { session, cfg, error, clearError } = useApp();
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        {cfg && !cfg.hasApiKey && (
          <div className="banner">OPENROUTER_API_KEY is not set on the server. Add it to server/.env and restart.</div>
        )}
        {error && (
          <div className="banner error" onClick={clearError}>{error} (click to dismiss)</div>
        )}
        {session ? <ChatView key={session.id} /> : <EmptyState />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ChatProvider>
        <Shell />
      </ChatProvider>
    </AppProvider>
  );
}
