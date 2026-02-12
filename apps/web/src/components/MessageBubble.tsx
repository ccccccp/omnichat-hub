import type { ChatMessage } from "@omnichat-hub/shared";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  return (
    <article className={`bubble ${message.role}`}>
      <b>{message.role === "user" ? "你" : "助手"}</b>
      <div className="markdown-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || "..."}</ReactMarkdown>
      </div>
    </article>
  );
}

