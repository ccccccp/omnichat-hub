import { env } from "../config/env.js";
import { streamText } from "../lib/sse.js";
import type { ChatMessage, ChatProvider } from "../schemas/chat.js";

function delay(ms: number) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

export function getDefaultModel(provider: ChatProvider) {
  return provider === "chatgpt" ? "gpt-5.2" : "deepseek-chat";
}

export function hasProviderKey(provider: ChatProvider) {
  return provider === "chatgpt" ? Boolean(env.openaiApiKey) : Boolean(env.deepseekApiKey);
}

export async function streamMock(
  provider: ChatProvider,
  messages: ChatMessage[],
  write: (event: string, data: unknown) => void
) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const providerName = provider === "chatgpt" ? "OpenAI(ChatGPT)" : "DeepSeek";
  const mockReply = `模拟流式回复（${providerName}）：你刚才说的是“${lastUser?.content ?? ""}”。请配置对应 API_KEY 获取真实模型输出。`;

  for (const ch of mockReply) {
    write("delta", { content: ch });
    await delay(22);
  }

  write("done", { reason: "mock-complete" });
}

async function streamFromOpenAI(
  payload: { model: string; temperature: number; messages: ChatMessage[] },
  write: (event: string, data: unknown) => void
) {
  const upstream = await fetch(`${env.openaiBaseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.openaiApiKey}`
    },
    body: JSON.stringify({
      model: payload.model,
      temperature: payload.temperature,
      messages: payload.messages,
      stream: true
    })
  });

  await pipeSseUpstream(upstream, write);
}

async function streamFromDeepSeek(
  payload: { model: string; temperature: number; messages: ChatMessage[] },
  write: (event: string, data: unknown) => void
) {
  const upstream = await fetch(`${env.deepseekBaseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.deepseekApiKey}`
    },
    body: JSON.stringify({
      model: payload.model,
      temperature: payload.temperature,
      messages: payload.messages,
      stream: true
    })
  });

  await pipeSseUpstream(upstream, write);
}

async function pipeSseUpstream(upstream: Response, write: (event: string, data: unknown) => void) {
  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "");
    let message = "Upstream request failed";

    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      if (parsed.error?.message) {
        message = parsed.error.message;
      }
    } catch {
      // keep fallback message
    }

    write("error", {
      message,
      status: upstream.status,
      detail: text
    });
    return;
  }

  let buffer = "";

  for await (const chunk of streamText(upstream.body)) {
    buffer += chunk;
    const parts = buffer.split("\n");
    buffer = parts.pop() ?? "";

    for (const line of parts) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;

      const data = trimmed.slice(5).trim();
      if (data === "[DONE]") {
        write("done", { reason: "upstream-done" });
        continue;
      }

      try {
        const json = JSON.parse(data) as {
          choices?: Array<{
            delta?: { content?: string };
            finish_reason?: string | null;
          }>;
        };

        const choice = json.choices?.[0];
        if (choice?.delta?.content) {
          write("delta", { content: choice.delta.content });
        }
        if (choice?.finish_reason) {
          write("done", { reason: choice.finish_reason });
        }
      } catch {
        // Ignore malformed chunk
      }
    }
  }
}

export async function streamByProvider(
  provider: ChatProvider,
  payload: { model: string; temperature: number; messages: ChatMessage[] },
  write: (event: string, data: unknown) => void
) {
  if (provider === "chatgpt") {
    await streamFromOpenAI(payload, write);
    return;
  }

  await streamFromDeepSeek(payload, write);
}
