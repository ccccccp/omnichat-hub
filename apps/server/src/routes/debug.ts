import type { FastifyInstance } from "fastify";
import { env } from "../config/env.js";
import { writeErrorLog } from "../lib/error-logger.js";

function maskKey(key: string) {
  if (!key) return "(missing)";
  if (key.length <= 10) return "***";
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

function timeoutSignal(ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

export async function registerDebugRoutes(app: FastifyInstance) {
  app.get("/api/debug/openai-check", async (_request, reply) => {
    const baseUrl = env.openaiBaseUrl.replace(/\/$/, "");
    const keyPresent = Boolean(env.openaiApiKey);
    const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || "";

    if (!keyPresent) {
      return {
        ok: false,
        reason: "OPENAI_API_KEY is missing",
        baseUrl,
        proxyEnabled: Boolean(proxyUrl),
        apiKeyMasked: maskKey(env.openaiApiKey)
      };
    }

    const { signal, clear } = timeoutSignal(15000);

    try {
      const upstream = await fetch(`${baseUrl}/v1/models`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${env.openaiApiKey}`,
          "Content-Type": "application/json"
        },
        signal
      });

      const text = await upstream.text();
      let errorType: string | null = null;
      let errorMessage: string | null = null;

      try {
        const parsed = JSON.parse(text) as { error?: { type?: string; message?: string } };
        errorType = parsed.error?.type || null;
        errorMessage = parsed.error?.message || null;
      } catch {
        // ignore json parse failures
      }

      const payload = {
        ok: upstream.ok,
        status: upstream.status,
        statusText: upstream.statusText,
        baseUrl,
        proxyEnabled: Boolean(proxyUrl),
        apiKeyMasked: maskKey(env.openaiApiKey),
        errorType,
        errorMessage,
        responseSnippet: text.slice(0, 600)
      };

      if (!upstream.ok) {
        await writeErrorLog(
          {
            source: "debug.openaiCheck",
            message: `OpenAI check failed with status ${upstream.status}`,
            details: payload
          },
          app.log
        );
      }

      return reply.code(upstream.ok ? 200 : 502).send(payload);
    } catch (error) {
      const err = error as Error & { cause?: unknown };

      await writeErrorLog(
        {
          source: "debug.openaiCheck",
          message: err.message || "OpenAI check failed",
          stack: err.stack,
          details: {
            baseUrl,
            proxyEnabled: Boolean(proxyUrl),
            cause: err.cause
          }
        },
        app.log
      );

      return reply.code(502).send({
        ok: false,
        reason: err.message || "OpenAI check failed",
        baseUrl,
        proxyEnabled: Boolean(proxyUrl),
        apiKeyMasked: maskKey(env.openaiApiKey),
        cause: err.cause ?? null
      });
    } finally {
      clear();
    }
  });
}
