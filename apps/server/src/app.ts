import Fastify from "fastify";
import cors from "@fastify/cors";
import type { FastifyInstance } from "fastify";
import { ProxyAgent, setGlobalDispatcher } from "undici";
import { env } from "./config/env.js";
import { writeErrorLog } from "./lib/error-logger.js";
import { registerChatRoutes } from "./routes/chat.js";
import { registerDebugRoutes } from "./routes/debug.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerSessionRoutes } from "./routes/sessions.js";

export async function createServer() {
  const app = Fastify({ logger: true });
  configureProxy(app);

  await app.register(cors, {
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "OPTIONS"]
  });

  app.addHook("onResponse", async (request, reply) => {
    if (reply.statusCode >= 500) {
      await writeErrorLog(
        {
          source: "http.response",
          message: `Request failed with status ${reply.statusCode}`,
          details: {
            method: request.method,
            url: request.url,
            statusCode: reply.statusCode,
            requestId: request.id
          }
        },
        app.log
      );
    }
  });

  app.setErrorHandler(async (error, request, reply) => {
    const message = error instanceof Error ? error.message : "Unknown server error";
    const stack = error instanceof Error ? error.stack : undefined;

    await writeErrorLog(
      {
        source: "http.errorHandler",
        message,
        stack,
        details: {
          method: request.method,
          url: request.url,
          requestId: request.id
        }
      },
      app.log
    );

    reply.code(500).send({ error: "Internal Server Error" });
  });

  await registerHealthRoutes(app);
  await registerDebugRoutes(app);
  await registerSessionRoutes(app);
  await registerChatRoutes(app);

  registerProcessErrorHooks(app);

  return app;
}

function configureProxy(app: FastifyInstance) {
  const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  if (!proxyUrl) return;

  setGlobalDispatcher(new ProxyAgent(proxyUrl));
  app.log.info({ proxyUrl }, "HTTP proxy enabled for outbound requests");
}

function registerProcessErrorHooks(app: FastifyInstance) {
  process.on("unhandledRejection", async (reason) => {
    const message = reason instanceof Error ? reason.message : String(reason);
    const stack = reason instanceof Error ? reason.stack : undefined;

    await writeErrorLog(
      {
        source: "process.unhandledRejection",
        message,
        stack
      },
      app.log
    );

    app.log.error({ err: reason }, "Unhandled promise rejection");
  });

  process.on("uncaughtException", async (error) => {
    await writeErrorLog(
      {
        source: "process.uncaughtException",
        message: error.message,
        stack: error.stack
      },
      app.log
    );

    app.log.error({ err: error }, "Uncaught exception");
  });
}

export { env };
