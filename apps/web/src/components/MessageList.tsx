import { useEffect, useLayoutEffect, useRef } from "react";
import type { ChatMessage } from "@omnichat-hub/shared";
import MessageBubble from "./MessageBubble";

interface MessageListProps {
  messages: ChatMessage[];
  sessionId?: string | null;
  forceFollow?: boolean;
}

const BOTTOM_THRESHOLD = 80;

export default function MessageList({ messages, sessionId, forceFollow = false }: MessageListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);

  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
  };

  const updateNearBottom = () => {
    const container = containerRef.current;
    if (!container) return;

    const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    isNearBottomRef.current = distanceToBottom <= BOTTOM_THRESHOLD;
  };

  useEffect(() => {
    scrollToBottom("auto");
    isNearBottomRef.current = true;
  }, [sessionId]);

  useLayoutEffect(() => {
    if (forceFollow || isNearBottomRef.current) {
      scrollToBottom("auto");
      isNearBottomRef.current = true;
    }
  }, [messages, forceFollow]);

  return (
    <div className="messages" ref={containerRef} onScroll={updateNearBottom}>
      {messages.map((message, index) => (
        <MessageBubble key={`${message.role}-${index}`} message={message} />
      ))}
    </div>
  );
}

