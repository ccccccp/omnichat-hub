import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { ProxyAgent, setGlobalDispatcher } from "undici";

const currentDir = dirname(fileURLToPath(import.meta.url));
const envCandidates = [
  resolve(process.cwd(), ".env"),
  resolve(currentDir, "../.env"),
  resolve(currentDir, "../../../.env")
];

for (const envPath of envCandidates) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
if (proxyUrl) {
  setGlobalDispatcher(new ProxyAgent(proxyUrl));
}

function maskKey(key: string) {
  if (key.length <= 10) return "***";
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

function withTimeout(ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { controller, clear: () => clearTimeout(timer) };
}

async function main() {
  const apiKey = process.env.OPENAI_API_KEY || "";
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com").replace(/\/$/, "");

  console.log("[OpenAI Test] Base URL:", baseUrl);
  console.log("[OpenAI Test] API Key:", apiKey ? maskKey(apiKey) : "(missing)");
  console.log("[OpenAI Test] Proxy:", proxyUrl || "(not set)");

  if (!apiKey) {
    console.error("[OpenAI Test] OPENAI_API_KEY 未配置，无法测试。");
    process.exit(1);
  }

  const { controller, clear } = withTimeout(15000);

  try {
    const resp = await fetch(`${baseUrl}/v1/models`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      signal: controller.signal
    });

    const text = await resp.text();
    const brief = text.length > 800 ? `${text.slice(0, 800)}...` : text;

    console.log("[OpenAI Test] HTTP Status:", resp.status, resp.statusText);

    if (resp.ok) {
      console.log("[OpenAI Test] 连接成功，接口可达。");
      console.log("[OpenAI Test] 响应片段:\n", brief);
      process.exit(0);
    }

    console.error("[OpenAI Test] 请求到达但返回非 2xx。\n", brief);
    process.exit(2);
  } catch (error) {
    if (error instanceof Error) {
      console.error("[OpenAI Test] 请求失败:", error.message);
    } else {
      console.error("[OpenAI Test] 请求失败:", String(error));
    }
    process.exit(3);
  } finally {
    clear();
  }
}

void main();
