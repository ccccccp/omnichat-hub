import { Navigate, Route, Routes, useParams } from "react-router-dom";
import ModelTabs from "./components/ModelTabs";
import { isChatProvider } from "./models";
import ChatWorkspace from "./pages/ChatWorkspace";

function ChatRoutePage() {
  const { provider } = useParams<{ provider: string }>();

  if (!provider || !isChatProvider(provider)) {
    return <Navigate to="/chat/deepseek" replace />;
  }

  return <ChatWorkspace provider={provider} />;
}

export default function App() {
  return (
    <main className="page">
      <section className="app-shell">
        <ModelTabs />
        <Routes>
          <Route path="/chat/:provider" element={<ChatRoutePage />} />
          <Route path="*" element={<Navigate to="/chat/deepseek" replace />} />
        </Routes>
      </section>
    </main>
  );
}
