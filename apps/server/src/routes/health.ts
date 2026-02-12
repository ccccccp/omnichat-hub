import type { FastifyInstance } from "fastify";

export async function registerHealthRoutes(app: FastifyInstance) {
  app.get("/api/health", async () => ({
    ok: true,
    service: "omnichat-hub-server",
    now: new Date().toISOString()
  }));
}

