import type { FastifyInstance } from "fastify";
import { writeErrorLog } from "../lib/error-logger.js";
import { toSseLine } from "../lib/sse.js";
import { chatSchema } from "../schemas/chat.js";
import {
  getDefaultModel,
  hasProviderKey,
  streamByProvider,
  streamMock
} from "../services/chat-stream.js";

export async function registerChatRoutes(app: FastifyInstance) {
  app.post("/api/chat/stream", async (request, reply) => {
    const parsed = chatSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid request body",
        detail: parsed.error.flatten()
      });
    }

    const payload = parsed.data;
    const model = payload.model || getDefaultModel(payload.provider);

    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });

    const write = (event: string, data: unknown) => {
      reply.raw.write(toSseLine(event, data));
    };

    try {
      if (!hasProviderKey(payload.provider)) {
        await streamMock(payload.provider, payload.messages, write);
        return;
      }

      await streamByProvider(
        payload.provider,
        {
          model,
          temperature: payload.temperature,
          messages: payload.messages
        },
        write
      );
    } catch (error) {
      await writeErrorLog(
        {
          source: "chat.stream",
          message: error instanceof Error ? error.message : "Unknown stream error",
          stack: error instanceof Error ? error.stack : undefined,
          details: {
            sessionId: payload.sessionId,
            provider: payload.provider,
            model
          }
        },
        app.log
      );

      write("error", {
        message: error instanceof Error ? error.message : "Unknown server error"
      });
    } finally {
      reply.raw.end();
    }
  });
}
