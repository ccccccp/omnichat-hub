# OmniChat Hub (聚智对话) Monorepo

## Stack
- Monorepo: pnpm workspace + Turborepo
- Backend: Node.js + Fastify (SSE streaming)
- Frontend: React + Vite + TypeScript

## Quick Start
1. Install dependencies
   ```bash
   pnpm install
   ```
2. Copy environment file
   ```bash
   copy .env.example .env
   ```
3. Start all apps
   ```bash
   pnpm dev
   ```

- Web: http://localhost:5173
- API: http://localhost:3001/api/health

## Environment
- `DEEPSEEK_API_KEY`: DeepSeek API key. If missing, server streams mock output for local development.
- `DEEPSEEK_BASE_URL`: Optional. Defaults to `https://api.deepseek.com`.
- `OPENAI_API_KEY`: OpenAI API key for ChatGPT tab.
- `OPENAI_BASE_URL`: Optional. Defaults to `https://api.openai.com`.
- `PORT`: Optional backend port, default `3001`.

## Model Tabs
- Frontend routes:
  - `/chat/deepseek` -> `deepseek-chat`
  - `/chat/chatgpt` -> `gpt-5.2`

## Session Persistence
- Chat sessions are persisted by server in `apps/server/data/sessions.json`.

## Error Logs
- Server error logs are persisted in `apps/server/logs/error.log`.

