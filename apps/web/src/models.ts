import type { ChatProvider } from "@omnichat-hub/shared";

export interface ProviderMeta {
  provider: ChatProvider;
  label: string;
  route: string;
  defaultModel: string;
  intro: string;
}

export const PROVIDERS: ProviderMeta[] = [
  {
    provider: "deepseek",
    label: "DeepSeek",
    route: "/chat/deepseek",
    defaultModel: "deepseek-chat",
    intro: "DeepSeek 模型对话"
  },
  {
    provider: "chatgpt",
    label: "ChatGPT",
    route: "/chat/chatgpt",
    defaultModel: "gpt-5.2",
    intro: "ChatGPT 5.2 模型对话"
  }
];

export function getProviderMeta(provider: ChatProvider) {
  return PROVIDERS.find((item) => item.provider === provider)!;
}

export function isChatProvider(value: string): value is ChatProvider {
  return value === "deepseek" || value === "chatgpt";
}

