import { useEffect, useMemo, useState } from "react";
import type { ChatMessage, ChatProvider, ChatSession, ChatSessionSummary } from "@omnichat-hub/shared";
import ChatComposer from "../components/ChatComposer";
import ChatHeader from "../components/ChatHeader";
import MessageList from "../components/MessageList";
import SessionSidebar from "../components/SessionSidebar";
import { getProviderMeta } from "../models";
import {
  createSession,
  deleteSessionById,
  getSessionById,
  getSessions,
  updateSessionMessages,
  updateSessionMeta
} from "../utils/api";
import { parseSseChunk } from "../utils/sse";

interface ChatWorkspaceProps {
  provider: ChatProvider;
}

const starter: ChatMessage[] = [
  {
    role: "assistant",
    content: "你好，我已经准备好开始流式对话。你可以试试 Markdown，例如：`代码`、- 列表、**加粗**。"
  }
];

function toSummary(session: ChatSession): ChatSessionSummary {
  return {
    id: session.id,
    provider: session.provider,
    title: session.title,
    pinned: session.pinned,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    messageCount: session.messages.length
  };
}

function sortSummaries(items: ChatSessionSummary[]) {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export default function ChatWorkspace({ provider }: ChatWorkspaceProps) {
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const providerMeta = getProviderMeta(provider);

  const canSend = useMemo(
    () => input.trim().length > 0 && !pending && !loadingMessages && Boolean(activeSessionId),
    [input, pending, loadingMessages, activeSessionId]
  );

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const upsertSummary = (session: ChatSession, resort: boolean) => {
    const summary = toSummary(session);

    setSessions((prev) => {
      const index = prev.findIndex((item) => item.id === summary.id);
      const next = [...prev];

      if (index === -1) {
        next.push(summary);
      } else {
        next[index] = summary;
      }

      return resort ? sortSummaries(next) : next;
    });
  };

  const loadSession = async (id: string) => {
    setLoadingMessages(true);
    try {
      const { session } = await getSessionById(id, provider);
      setActiveSessionId(session.id);
      setMessages(session.messages);
      upsertSummary(session, false);
    } finally {
      setLoadingMessages(false);
    }
  };

  const createNewSession = async () => {
    if (pending) return;

    const { session } = await createSession({
      provider,
      title: "新会话",
      messages: starter
    });

    setActiveSessionId(session.id);
    setMessages(session.messages);
    setInput("");
    upsertSummary(session, true);
  };

  const refreshSessions = async () => {
    const { sessions: fetched } = await getSessions(provider);
    setSessions(sortSummaries(fetched));
    return fetched;
  };

  useEffect(() => {
    const init = async () => {
      setLoadingSessions(true);
      setLoadingMessages(false);
      setPending(false);
      setInput("");

      try {
        const fetched = await refreshSessions();

        if (fetched.length === 0) {
          const { session } = await createSession({ provider, title: "新会话", messages: starter });
          setSessions([toSummary(session)]);
          setActiveSessionId(session.id);
          setMessages(session.messages);
          return;
        }

        await loadSession(fetched[0].id);
      } catch {
        setMessages([
          {
            role: "assistant",
            content: "初始化会话失败，请刷新页面重试。"
          }
        ]);
      } finally {
        setLoadingSessions(false);
      }
    };

    void init();
  }, [provider]);

  const handleTogglePin = async (session: ChatSessionSummary) => {
    const { session: updated } = await updateSessionMeta(session.id, provider, {
      pinned: !session.pinned
    });
    upsertSummary(updated, true);
  };

  const handleRenameSession = async (session: ChatSessionSummary) => {
    const nextTitle = window.prompt("请输入新的会话标题", session.title)?.trim();
    if (!nextTitle || nextTitle === session.title) return;

    const { session: updated } = await updateSessionMeta(session.id, provider, {
      title: nextTitle
    });
    upsertSummary(updated, false);
  };

  const handleDeleteSession = async (session: ChatSessionSummary) => {
    const ok = window.confirm(`确认删除会话“${session.title}”？`);
    if (!ok) return;

    await deleteSessionById(session.id, provider);

    const remaining = sessions.filter((item) => item.id !== session.id);
    setSessions(remaining);

    if (activeSessionId !== session.id) return;

    if (remaining.length > 0) {
      await loadSession(remaining[0].id);
      return;
    }

    await createNewSession();
  };

  const handleSend = async () => {
    const userText = input.trim();
    if (!userText || pending || !activeSessionId) return;

    const userMessage: ChatMessage = { role: "user", content: userText };
    const baseMessages = messages;
    setMessages([...baseMessages, userMessage, { role: "assistant", content: "" }]);
    setInput("");
    setPending(true);

    let assistantText = "";

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          provider,
          model: providerMeta.defaultModel,
          temperature: 0.7,
          messages: [...baseMessages, userMessage]
        })
      });

      if (!response.ok || !response.body) {
        throw new Error(`请求失败: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const eventText of events) {
          const { event, data } = parseSseChunk(eventText);
          if (!data) continue;

          if (event === "delta") {
            const parsed = JSON.parse(data) as { content?: string };
            if (!parsed.content) continue;

            assistantText += parsed.content;
            setMessages((prev) => {
              const lastIndex = prev.length - 1;
              const last = prev[lastIndex];
              if (!last || last.role !== "assistant") return prev;

              return [
                ...prev.slice(0, lastIndex),
                { ...last, content: `${last.content}${parsed.content}` }
              ];
            });
          }

          if (event === "error") {
            const parsed = JSON.parse(data) as { message?: string };
            throw new Error(parsed.message || "服务端发生错误");
          }
        }
      }

      const finalMessages = [
        ...baseMessages,
        userMessage,
        { role: "assistant", content: assistantText || "模型未返回文本内容。" }
      ] satisfies ChatMessage[];

      setMessages(finalMessages);
      const { session } = await updateSessionMessages(activeSessionId, provider, finalMessages);
      upsertSummary(session, true);
    } catch (error) {
      const errorMessage = `发生错误：${error instanceof Error ? error.message : "未知错误"}`;
      const failedMessages = [
        ...baseMessages,
        userMessage,
        { role: "assistant", content: errorMessage }
      ] satisfies ChatMessage[];
      setMessages(failedMessages);

      try {
        const { session } = await updateSessionMessages(activeSessionId, provider, failedMessages);
        upsertSummary(session, true);
      } catch {
        // ignore secondary persist errors
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="workspace">
      <SessionSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        loading={loadingSessions}
        disabled={pending}
        onCreateSession={() => void createNewSession()}
        onSelectSession={(id) => void loadSession(id)}
        onTogglePin={(session) => void handleTogglePin(session)}
        onRenameSession={(session) => void handleRenameSession(session)}
        onDeleteSession={(session) => void handleDeleteSession(session)}
      />

      <section className="chat-card">
        <ChatHeader title={activeSession?.title ?? "会话加载中..."} subtitle={`${providerMeta.intro} · ${providerMeta.defaultModel}`} />
        {loadingMessages ? (
          <div className="messages-loading">加载会话中...</div>
        ) : (
          <MessageList messages={messages} sessionId={activeSessionId} forceFollow={pending} />
        )}
        <ChatComposer
          input={input}
          pending={pending}
          canSend={canSend}
          onChange={setInput}
          onSend={() => void handleSend()}
        />
      </section>
    </section>
  );
}

