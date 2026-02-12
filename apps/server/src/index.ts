import { createServer, env } from "./app.js";
import { writeErrorLog } from "./lib/error-logger.js";

const app = await createServer();

try {
  await app.listen({ port: env.port, host: "0.0.0.0" });
} catch (error) {
  await writeErrorLog(
    {
      source: "server.start",
      message: error instanceof Error ? error.message : "Unknown startup error",
      stack: error instanceof Error ? error.stack : undefined
    },
    app.log
  );

  app.log.error({ err: error }, "Failed to start server");
  process.exit(1);
}

