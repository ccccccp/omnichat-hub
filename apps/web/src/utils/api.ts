import type { ChatMessage, ChatProvider, ChatSession, ChatSessionSummary } from "@omnichat-hub/shared";

const apiBase = "/api";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const hasBody = init?.body !== undefined && init?.body !== null;

  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `请求失败: ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function getSessions(provider: ChatProvider) {
  return requestJson<{ sessions: ChatSessionSummary[] }>(`/sessions?provider=${provider}`);
}

export async function getSessionById(id: string, provider: ChatProvider) {
  return requestJson<{ session: ChatSession }>(`/sessions/${id}?provider=${provider}`);
}

export async function createSession(input: {
  provider: ChatProvider;
  title?: string;
  messages?: ChatMessage[];
}) {
  return requestJson<{ session: ChatSession }>("/sessions", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function updateSessionMessages(id: string, provider: ChatProvider, messages: ChatMessage[]) {
  return requestJson<{ session: ChatSession }>(`/sessions/${id}/messages?provider=${provider}`, {
    method: "PUT",
    body: JSON.stringify({ messages })
  });
}

export async function updateSessionMeta(
  id: string,
  provider: ChatProvider,
  input: { title?: string; pinned?: boolean }
) {
  return requestJson<{ session: ChatSession }>(`/sessions/${id}?provider=${provider}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export async function deleteSessionById(id: string, provider: ChatProvider) {
  return requestJson<{ ok: boolean }>(`/sessions/${id}?provider=${provider}`, {
    method: "DELETE"
  });
}

