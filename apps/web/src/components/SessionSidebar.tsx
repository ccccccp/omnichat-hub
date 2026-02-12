import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import type { ChatSessionSummary } from "@omnichat-hub/shared";

interface SessionSidebarProps {
  sessions: ChatSessionSummary[];
  activeSessionId: string | null;
  loading: boolean;
  disabled?: boolean;
  onCreateSession: () => void;
  onSelectSession: (id: string) => void;
  onTogglePin: (session: ChatSessionSummary) => void;
  onRenameSession: (session: ChatSessionSummary) => void;
  onDeleteSession: (session: ChatSessionSummary) => void;
}

interface ContextMenuState {
  x: number;
  y: number;
  session: ChatSessionSummary;
}

function toLocalTime(iso: string) {
  return new Date(iso).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function SessionSidebar({
  sessions,
  activeSessionId,
  loading,
  disabled,
  onCreateSession,
  onSelectSession,
  onTogglePin,
  onRenameSession,
  onDeleteSession
}: SessionSidebarProps) {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  useEffect(() => {
    const closeMenu = () => setMenu(null);
    window.addEventListener("click", closeMenu);
    window.addEventListener("scroll", closeMenu, true);

    return () => {
      window.removeEventListener("click", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, []);

  const openMenu = (event: MouseEvent, session: ChatSessionSummary) => {
    event.preventDefault();
    if (disabled) return;

    setMenu({
      x: event.clientX,
      y: event.clientY,
      session
    });
  };

  return (
    <aside className="session-sidebar">
      <div className="session-header">
        <h2>会话</h2>
        <button className="new-session-btn" onClick={onCreateSession} disabled={disabled}>
          + 新会话
        </button>
      </div>

      <div className="session-list">
        {loading ? <p className="session-empty">加载中...</p> : null}
        {!loading && sessions.length === 0 ? <p className="session-empty">暂无历史会话</p> : null}

        {sessions.map((session) => (
          <button
            key={session.id}
            className={`session-item ${session.id === activeSessionId ? "active" : ""}`}
            onClick={() => onSelectSession(session.id)}
            onContextMenu={(event) => openMenu(event, session)}
            disabled={disabled}
          >
            <span className="title-row">
              <span className="title">{session.title}</span>
              {session.pinned ? <span className="pin-tag">置顶</span> : null}
            </span>
            <span className="meta">
              {toLocalTime(session.updatedAt)} · {session.messageCount} 条
            </span>
          </button>
        ))}
      </div>

      {menu ? (
        <div className="session-menu" style={{ left: menu.x, top: menu.y }} onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => {
              onTogglePin(menu.session);
              setMenu(null);
            }}
          >
            {menu.session.pinned ? "取消置顶" : "置顶"}
          </button>
          <button
            onClick={() => {
              onRenameSession(menu.session);
              setMenu(null);
            }}
          >
            重命名
          </button>
          <button
            className="danger"
            onClick={() => {
              onDeleteSession(menu.session);
              setMenu(null);
            }}
          >
            删除会话
          </button>
        </div>
      ) : null}
    </aside>
  );
}

