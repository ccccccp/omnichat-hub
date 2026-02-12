export type ChatRole = "system" | "user" | "assistant";
export type ChatProvider = "deepseek" | "chatgpt";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatRequest {
  sessionId: string;
  provider: ChatProvider;
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
}

export interface ChatSession {
  id: string;
  provider: ChatProvider;
  title: string;
  pinned: boolean;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatSessionSummary {
  id: string;
  provider: ChatProvider;
  title: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}
