"use server"

import { db } from "@/lib/db"
import { aiSettings } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { getUserAndTeam } from "@/lib/team"
import { encrypt, decrypt } from "@/lib/encryption"
import { getMessage, getThreadMessages } from "./messages"
import { assistDraft, suggestReplies, summarizeThread } from "@/lib/ai"
import {
  AI_PROVIDER_LABELS,
  AiProviderError,
  type AiAssistTone,
  type AiProvider,
  type AiThreadMessage,
} from "@/lib/ai/types"

export interface AiSettingsSummary {
  configured: boolean
  provider: AiProvider | null
  providerLabel: string | null
  model: string | null
  keyHint: string | null
}

export type AiActionResult<T> =
  | ({ ok: true; provider: AiProvider; providerLabel: string } & T)
  | { ok: false; code: "NO_KEY" | "RATE_LIMIT" | "PROVIDER_ERROR"; error: string }

function isValidProvider(val: string): val is AiProvider {
  return val === "gemini" || val === "openai" || val === "anthropic"
}

export async function getAiSettings(): Promise<AiSettingsSummary> {
  const { user } = await getUserAndTeam()
  const [row] = await db
    .select({
      provider: aiSettings.provider,
      model: aiSettings.model,
      keyHint: aiSettings.keyHint,
    })
    .from(aiSettings)
    .where(eq(aiSettings.userId, user.id))
    .limit(1)

  if (!row || !isValidProvider(row.provider)) {
    return { configured: false, provider: null, providerLabel: null, model: null, keyHint: null }
  }

  return {
    configured: true,
    provider: row.provider,
    providerLabel: AI_PROVIDER_LABELS[row.provider],
    model: row.model ?? null,
    keyHint: row.keyHint,
  }
}

export async function saveAiSettings(input: {
  provider: AiProvider
  model?: string
  apiKey?: string
}): Promise<AiSettingsSummary> {
  const { user } = await getUserAndTeam()
  if (!isValidProvider(input.provider)) {
    throw new Error("Unsupported AI provider")
  }

  const trimmedModel = input.model?.trim() || null
  const trimmedKey = input.apiKey?.trim()

  const [existing] = await db
    .select({ id: aiSettings.id, encryptedApiKey: aiSettings.encryptedApiKey, keyHint: aiSettings.keyHint })
    .from(aiSettings)
    .where(eq(aiSettings.userId, user.id))
    .limit(1)

  if (!trimmedKey && !existing) {
    throw new Error("Please enter an API key")
  }

  const encryptedApiKey = trimmedKey ? encrypt(trimmedKey) : existing!.encryptedApiKey
  const keyHint = trimmedKey
    ? `••••${trimmedKey.slice(-4)}`
    : existing!.keyHint

  if (existing) {
    await db
      .update(aiSettings)
      .set({
        provider: input.provider,
        model: trimmedModel,
        encryptedApiKey,
        keyHint,
        updatedAt: new Date(),
      })
      .where(eq(aiSettings.id, existing.id))
  } else {
    await db.insert(aiSettings).values({
      userId: user.id,
      provider: input.provider,
      model: trimmedModel,
      encryptedApiKey,
      keyHint,
    })
  }

  return {
    configured: true,
    provider: input.provider,
    providerLabel: AI_PROVIDER_LABELS[input.provider],
    model: trimmedModel,
    keyHint,
  }
}

export async function deleteAiSettings(): Promise<void> {
  const { user } = await getUserAndTeam()
  await db.delete(aiSettings).where(eq(aiSettings.userId, user.id))
}

async function getDecryptedUserAiConfig(userId: string) {
  const [row] = await db
    .select()
    .from(aiSettings)
    .where(eq(aiSettings.userId, userId))
    .limit(1)

  if (!row || !isValidProvider(row.provider)) return null
  return {
    provider: row.provider,
    model: row.model,
    apiKey: decrypt(row.encryptedApiKey),
  }
}

function toThreadInput(messages: Awaited<ReturnType<typeof getThreadMessages>>): AiThreadMessage[] {
  return messages.map((m) => ({
    fromName: m.fromName,
    fromAddress: m.fromAddress,
    date: m.receivedAt,
    bodyText: m.body || m.preview || "",
  }))
}

function mapAiError(err: unknown): { ok: false; code: "RATE_LIMIT" | "PROVIDER_ERROR"; error: string } {
  if (err instanceof AiProviderError) {
    return {
      ok: false,
      code: err.isRateLimit ? "RATE_LIMIT" : "PROVIDER_ERROR",
      error: err.message,
    }
  }
  return { ok: false, code: "PROVIDER_ERROR", error: "AI request failed. Please try again." }
}

export async function aiSummarizeThread(
  messageId: number
): Promise<AiActionResult<{ summary: string; keyPoints: string[] }>> {
  const { user } = await getUserAndTeam()
  const config = await getDecryptedUserAiConfig(user.id)
  if (!config) {
    return { ok: false, code: "NO_KEY", error: "No BYOK API key configured. Add one in Settings → AI (BYOK)." }
  }

  const thread = await getThreadMessages(messageId)
  const msgs = thread.length > 0 ? thread : ((await getMessage(messageId)) ? [await getMessage(messageId)] : [])
  const valid = msgs.filter((m): m is NonNullable<typeof m> => Boolean(m))
  if (valid.length === 0) {
    return { ok: false, code: "PROVIDER_ERROR", error: "Message not found." }
  }

  try {
    const res = await summarizeThread(config, toThreadInput(valid))
    return { ok: true, provider: config.provider, providerLabel: AI_PROVIDER_LABELS[config.provider], ...res }
  } catch (err) {
    return mapAiError(err)
  }
}

export async function aiSuggestReplies(
  messageId: number
): Promise<AiActionResult<{ replies: string[] }>> {
  const { user } = await getUserAndTeam()
  const config = await getDecryptedUserAiConfig(user.id)
  if (!config) {
    return { ok: false, code: "NO_KEY", error: "No BYOK API key configured. Add one in Settings → AI (BYOK)." }
  }

  const thread = await getThreadMessages(messageId)
  const msgs = thread.length > 0 ? thread : ((await getMessage(messageId)) ? [await getMessage(messageId)] : [])
  const valid = msgs.filter((m): m is NonNullable<typeof m> => Boolean(m))
  if (valid.length === 0) {
    return { ok: false, code: "PROVIDER_ERROR", error: "Message not found." }
  }

  try {
    const replies = await suggestReplies(config, toThreadInput(valid))
    return { ok: true, provider: config.provider, providerLabel: AI_PROVIDER_LABELS[config.provider], replies }
  } catch (err) {
    return mapAiError(err)
  }
}

export async function aiAssistCompose(input: {
  text: string
  tone: AiAssistTone
  subject?: string
  replyContext?: string
}): Promise<AiActionResult<{ text: string }>> {
  const { user } = await getUserAndTeam()
  const config = await getDecryptedUserAiConfig(user.id)
  if (!config) {
    return { ok: false, code: "NO_KEY", error: "No BYOK API key configured. Add one in Settings → AI (BYOK)." }
  }

  try {
    const text = await assistDraft(config, input)
    return { ok: true, provider: config.provider, providerLabel: AI_PROVIDER_LABELS[config.provider], text }
  } catch (err) {
    return mapAiError(err)
  }
}
