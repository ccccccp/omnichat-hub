import { z } from "zod";

export const providerSchema = z.enum(["deepseek", "chatgpt"]);

export const messageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1)
});

export type ChatMessage = z.infer<typeof messageSchema>;
export type ChatProvider = z.infer<typeof providerSchema>;

export const chatSchema = z.object({
  sessionId: z.string().min(1),
  provider: providerSchema,
  messages: z.array(messageSchema).min(1),
  model: z.string().optional(),
  temperature: z.number().min(0).max(2).optional().default(0.7)
});

export const sessionQuerySchema = z.object({
  provider: providerSchema
});

export const createSessionSchema = z.object({
  provider: providerSchema,
  title: z.string().trim().min(1).max(80).optional(),
  messages: z.array(messageSchema).optional().default([])
});

export const updateMessagesSchema = z.object({
  messages: z.array(messageSchema)
});

export const updateSessionMetaSchema = z
  .object({
    title: z.string().trim().min(1).max(80).optional(),
    pinned: z.boolean().optional()
  })
  .refine((value) => value.title !== undefined || value.pinned !== undefined, {
    message: "At least one of title or pinned must be provided"
  });
