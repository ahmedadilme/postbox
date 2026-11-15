import "server-only"
import { callGemini } from "./providers/gemini"
import { callOpenAI } from "./providers/openai"
import { callAnthropic } from "./providers/anthropic"
import type { AiAssistTone, AiProviderConfig, AiThreadMessage } from "./types"

function formatThreadForPrompt(messages: AiThreadMessage[]): string {
  const combined = messages
    .map(
      (m, i) =>
        `[${i + 1}] From: ${m.fromName ? `${m.fromName} <${m.fromAddress}>` : m.fromAddress} (${m.date})\n${m.bodyText.trim()}`
    )
    .join("\n\n---\n\n")
  return combined.slice(0, 12_000)
}

async function runPrompt(config: AiProviderConfig, systemPrompt: string, userPrompt: string): Promise<string> {
  switch (config.provider) {
    case "gemini":
      return callGemini(config.apiKey, systemPrompt, userPrompt, config.model)
    case "openai":
      return callOpenAI(config.apiKey, systemPrompt, userPrompt, config.model)
    case "anthropic":
      return callAnthropic(config.apiKey, systemPrompt, userPrompt, config.model)
  }
}

export async function summarizeThread(
  config: AiProviderConfig,
  messages: AiThreadMessage[]
): Promise<{ summary: string; keyPoints: string[] }> {
  const systemPrompt =
    "You summarize email threads concisely. Respond with strict JSON: {\"summary\": string, \"keyPoints\": string[]} with 2-4 short bullet points in keyPoints. No markdown fences."
  const userPrompt = `Summarize this email thread:\n\n${formatThreadForPrompt(messages)}`
  const raw = await runPrompt(config, systemPrompt, userPrompt)

  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim()
  try {
    const parsed = JSON.parse(cleaned) as { summary?: string; keyPoints?: unknown }
    if (typeof parsed.summary === "string" && parsed.summary.trim()) {
      return {
        summary: parsed.summary.trim(),
        keyPoints: Array.isArray(parsed.keyPoints)
          ? parsed.keyPoints.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, 5)
          : [],
      }
    }
  } catch {
    // Fallback to plain text if provider didn't return strict JSON
  }
  return { summary: raw.trim(), keyPoints: [] }
}

export async function suggestReplies(
  config: AiProviderConfig,
  messages: AiThreadMessage[]
): Promise<string[]> {
  const systemPrompt =
    "You suggest 3 short, natural email replies to the latest message in a thread. Respond with strict JSON: {\"replies\": string[]} where each reply is 1-2 sentences. No markdown fences."
  const userPrompt = `Suggest 3 quick replies for this thread:\n\n${formatThreadForPrompt(messages)}`
  const raw = await runPrompt(config, systemPrompt, userPrompt)

  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim()
  try {
    const parsed = JSON.parse(cleaned) as { replies?: unknown }
    if (Array.isArray(parsed.replies)) {
      const items = parsed.replies.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, 3)
      if (items.length > 0) return items
    }
  } catch {
    // Fallback line-splitting
  }
  return raw
    .split(/\n+/)
    .map((l) => l.replace(/^[-*\d.)\s]+/, "").trim())
    .filter(Boolean)
    .slice(0, 3)
}

export async function assistDraft(
  config: AiProviderConfig,
  params: { text: string; tone: AiAssistTone; subject?: string; replyContext?: string }
): Promise<string> {
  const instructionMap: Record<AiAssistTone, string> = {
    improve: "Improve the clarity, grammar, and professional tone of this email draft while preserving its meaning. Return only the revised email body text.",
    shorten: "Make this email draft concise and direct without losing key information. Return only the shortened email body text.",
    draft_reply: "Draft a polite, clear email reply based on the subject/context and any rough notes provided. Return only the email body text.",
  }

  const systemPrompt = instructionMap[params.tone]
  const parts = [
    params.subject ? `Subject: ${params.subject}` : "",
    params.replyContext ? `Context:\n${params.replyContext.slice(0, 4000)}` : "",
    params.text.trim() ? `Draft:\n${params.text.slice(0, 6000)}` : "Draft: (empty — write a brief starter reply)",
  ].filter(Boolean)

  return runPrompt(config, systemPrompt, parts.join("\n\n"))
}
