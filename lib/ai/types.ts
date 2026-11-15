export type AiProvider = "gemini" | "openai" | "anthropic"

export interface AiProviderConfig {
  provider: AiProvider
  apiKey: string
  model?: string | null
}

export interface AiThreadMessage {
  fromName: string
  fromAddress: string
  date: string
  bodyText: string
}

export type AiAssistTone = "improve" | "shorten" | "draft_reply"

export class AiProviderError extends Error {
  status?: number
  isRateLimit: boolean

  constructor(message: string, status?: number) {
    super(message)
    this.name = "AiProviderError"
    this.status = status
    this.isRateLimit = status === 429
  }
}

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  anthropic: "Anthropic",
}

export const AI_DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-haiku-latest",
}
