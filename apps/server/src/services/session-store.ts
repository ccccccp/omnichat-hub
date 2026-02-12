import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { env } from "../config/env.js";
import type { ChatMessage, ChatProvider } from "../schemas/chat.js";

const sessionsFile = resolve(env.dataDir, "sessions.json");

export interface StoredSession {
  id: string;
  provider: ChatProvider;
  title: string;
  pinned: boolean;
  titleEdited: boolean;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

interface SessionStore {
  sessions: StoredSession[];
}

function normalizeTitle(text: string) {
  return text.trim().slice(0, 30) || "新会话";
}

function inferTitleFromMessages(messages: ChatMessage[]) {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "新会话";
  return normalizeTitle(firstUser.content);
}

async function ensureStore() {
  if (!existsSync(env.dataDir)) {
    await mkdir(env.dataDir, { recursive: true });
  }

  if (!existsSync(sessionsFile)) {
    await writeFile(sessionsFile, JSON.stringify({ sessions: [] }, null, 2), "utf-8");
  }
}

async function readStore(): Promise<SessionStore> {
  await ensureStore();
  const raw = await readFile(sessionsFile, "utf-8");

  try {
    const parsed = JSON.parse(raw) as { sessions?: Array<Partial<StoredSession>> };
    if (!Array.isArray(parsed.sessions)) return { sessions: [] };

    const sessions = parsed.sessions
      .filter((item): item is Partial<StoredSession> & { id: string } => Boolean(item?.id))
      .map((item) => ({
        id: item.id,
        provider: (item.provider === "chatgpt" ? "chatgpt" : "deepseek") as ChatProvider,
        title: item.title || "新会话",
        pinned: Boolean(item.pinned),
        titleEdited: Boolean(item.titleEdited),
        messages: Array.isArray(item.messages) ? item.messages : [],
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
      }));

    return { sessions };
  } catch {
    return { sessions: [] };
  }
}

async function writeStore(store: SessionStore) {
  await ensureStore();
  await writeFile(sessionsFile, JSON.stringify(store, null, 2), "utf-8");
}

function toSessionSummary(session: StoredSession) {
  return {
    id: session.id,
    provider: session.provider,
    title: session.title,
    pinned: session.pinned,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    messageCount: session.messages.length
  };
}

function sortSessions(a: StoredSession, b: StoredSession) {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

export async function listSessions(provider: ChatProvider) {
  const store = await readStore();

  return [...store.sessions]
    .filter((session) => session.provider === provider)
    .sort(sortSessions)
    .map(toSessionSummary);
}

export async function getSessionById(id: string, provider: ChatProvider) {
  const store = await readStore();
  return store.sessions.find((session) => session.id === id && session.provider === provider) ?? null;
}

export async function createSession(input: { provider: ChatProvider; title?: string; messages: ChatMessage[] }) {
  const now = new Date().toISOString();
  const store = await readStore();

  const hasCustomTitle = Boolean(input.title);
  const session: StoredSession = {
    id: randomUUID(),
    provider: input.provider,
    title: hasCustomTitle ? normalizeTitle(input.title!) : inferTitleFromMessages(input.messages),
    pinned: false,
    titleEdited: hasCustomTitle,
    messages: input.messages,
    createdAt: now,
    updatedAt: now
  };

  store.sessions.push(session);
  store.sessions.sort(sortSessions);
  await writeStore(store);

  return session;
}

export async function updateSessionMessages(id: string, provider: ChatProvider, messages: ChatMessage[]) {
  const store = await readStore();
  const session = store.sessions.find((item) => item.id === id && item.provider === provider);
  if (!session) return null;

  session.messages = messages;
  session.updatedAt = new Date().toISOString();
  if (!session.titleEdited) {
    session.title = inferTitleFromMessages(messages);
  }

  store.sessions.sort(sortSessions);
  await writeStore(store);
  return session;
}

export async function updateSessionMeta(
  id: string,
  provider: ChatProvider,
  input: { title?: string; pinned?: boolean }
) {
  const store = await readStore();
  const session = store.sessions.find((item) => item.id === id && item.provider === provider);
  if (!session) return null;

  if (input.title !== undefined) {
    session.title = normalizeTitle(input.title);
    session.titleEdited = true;
  }

  if (input.pinned !== undefined) {
    session.pinned = input.pinned;
  }

  session.updatedAt = new Date().toISOString();
  store.sessions.sort(sortSessions);
  await writeStore(store);
  return session;
}

export async function deleteSession(id: string, provider: ChatProvider) {
  const store = await readStore();
  const index = store.sessions.findIndex((item) => item.id === id && item.provider === provider);
  if (index === -1) return false;

  store.sessions.splice(index, 1);
  await writeStore(store);
  return true;
}
