import type { FastifyInstance } from "fastify";
import { writeErrorLog } from "../lib/error-logger.js";
import {
  createSessionSchema,
  sessionQuerySchema,
  updateMessagesSchema,
  updateSessionMetaSchema
} from "../schemas/chat.js";
import {
  createSession,
  deleteSession,
  getSessionById,
  listSessions,
  updateSessionMessages,
  updateSessionMeta
} from "../services/session-store.js";

export async function registerSessionRoutes(app: FastifyInstance) {
  app.get("/api/sessions", async (request, reply) => {
    const parsedQuery = sessionQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: "Invalid query", detail: parsedQuery.error.flatten() });
    }

    const sessions = await listSessions(parsedQuery.data.provider);
    return { sessions };
  });

  app.get("/api/sessions/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsedQuery = sessionQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: "Invalid query", detail: parsedQuery.error.flatten() });
    }

    const session = await getSessionById(id, parsedQuery.data.provider);

    if (!session) {
      return reply.code(404).send({ error: "Session not found" });
    }

    return { session };
  });

  app.post("/api/sessions", async (request, reply) => {
    const parsed = createSessionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request", detail: parsed.error.flatten() });
    }

    try {
      const session = await createSession({
        provider: parsed.data.provider,
        title: parsed.data.title,
        messages: parsed.data.messages
      });
      return reply.code(201).send({ session });
    } catch (error) {
      await writeErrorLog(
        {
          source: "sessions.create",
          message: error instanceof Error ? error.message : "Unknown session create error",
          stack: error instanceof Error ? error.stack : undefined,
          details: { provider: parsed.data.provider }
        },
        app.log
      );

      return reply.code(500).send({ error: "Failed to create session" });
    }
  });

  app.put("/api/sessions/:id/messages", async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateMessagesSchema.safeParse(request.body);
    const parsedQuery = sessionQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request", detail: parsed.error.flatten() });
    }
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: "Invalid query", detail: parsedQuery.error.flatten() });
    }

    try {
      const session = await updateSessionMessages(id, parsedQuery.data.provider, parsed.data.messages);
      if (!session) {
        return reply.code(404).send({ error: "Session not found" });
      }

      return { session };
    } catch (error) {
      await writeErrorLog(
        {
          source: "sessions.updateMessages",
          message: error instanceof Error ? error.message : "Unknown session update error",
          stack: error instanceof Error ? error.stack : undefined,
          details: { sessionId: id, provider: parsedQuery.data.provider }
        },
        app.log
      );

      return reply.code(500).send({ error: "Failed to update session messages" });
    }
  });

  app.patch("/api/sessions/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsedBody = updateSessionMetaSchema.safeParse(request.body);
    const parsedQuery = sessionQuerySchema.safeParse(request.query);

    if (!parsedBody.success) {
      return reply.code(400).send({ error: "Invalid request", detail: parsedBody.error.flatten() });
    }
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: "Invalid query", detail: parsedQuery.error.flatten() });
    }

    try {
      const session = await updateSessionMeta(id, parsedQuery.data.provider, parsedBody.data);
      if (!session) {
        return reply.code(404).send({ error: "Session not found" });
      }

      return { session };
    } catch (error) {
      await writeErrorLog(
        {
          source: "sessions.updateMeta",
          message: error instanceof Error ? error.message : "Unknown session meta update error",
          stack: error instanceof Error ? error.stack : undefined,
          details: { sessionId: id, provider: parsedQuery.data.provider }
        },
        app.log
      );

      return reply.code(500).send({ error: "Failed to update session" });
    }
  });

  app.delete("/api/sessions/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsedQuery = sessionQuerySchema.safeParse(request.query);

    if (!parsedQuery.success) {
      return reply.code(400).send({ error: "Invalid query", detail: parsedQuery.error.flatten() });
    }

    try {
      const ok = await deleteSession(id, parsedQuery.data.provider);
      if (!ok) {
        return reply.code(404).send({ error: "Session not found" });
      }

      return { ok: true };
    } catch (error) {
      await writeErrorLog(
        {
          source: "sessions.delete",
          message: error instanceof Error ? error.message : "Unknown session delete error",
          stack: error instanceof Error ? error.stack : undefined,
          details: { sessionId: id, provider: parsedQuery.data.provider }
        },
        app.log
      );

      return reply.code(500).send({ error: "Failed to delete session" });
    }
  });
}
