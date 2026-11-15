import { AI_DEFAULT_MODELS, AiProviderError } from "../types"

export async function callAnthropic(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  model?: string | null
): Promise<string> {
  const chosenModel = model?.trim() || AI_DEFAULT_MODELS.anthropic

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: chosenModel,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  })

  if (!res.ok) {
    const msg =
      res.status === 429
        ? "Anthropic rate limit reached (429). Wait a moment or check your Anthropic console quota."
        : res.status === 401 || res.status === 403
        ? "Anthropic API key was rejected. Check your key in Settings."
        : `Anthropic request failed (${res.status}).`
    throw new AiProviderError(msg, res.status)
  }

  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>
  }
  const text = data.content
    ?.filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("")
    .trim()
  if (!text) throw new AiProviderError("Anthropic returned an empty response.")
  return text
}
