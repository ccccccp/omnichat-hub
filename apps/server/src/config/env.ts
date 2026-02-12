import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const currentDir = dirname(fileURLToPath(import.meta.url));
const envCandidates = [
  resolve(process.cwd(), ".env"),
  resolve(currentDir, "../../.env"),
  resolve(currentDir, "../../../../.env")
];

for (const envPath of envCandidates) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

export const env = {
  port: Number(process.env.PORT || 3001),
  deepseekBaseUrl: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
  deepseekApiKey: process.env.DEEPSEEK_API_KEY || "",
  openaiBaseUrl: process.env.OPENAI_BASE_URL || "https://api.openai.com",
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  dataDir: resolve(currentDir, "../../data"),
  logsDir: resolve(currentDir, "../../logs")
};
