import { appendFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import type { FastifyBaseLogger } from "fastify";
import { env } from "../config/env.js";

interface ErrorLogInput {
  source: string;
  message: string;
  stack?: string;
  details?: unknown;
}

const errorLogFile = resolve(env.logsDir, "error.log");

export async function writeErrorLog(input: ErrorLogInput, logger?: FastifyBaseLogger) {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    ...input
  });

  try {
    await mkdir(env.logsDir, { recursive: true });
    await appendFile(errorLogFile, `${line}\n`, "utf-8");
  } catch (error) {
    logger?.error({ err: error }, "Failed to persist error log");
  }
}

