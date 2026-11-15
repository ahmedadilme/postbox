import { AI_DEFAULT_MODELS, AiProviderError } from "../types"

export async function callOpenAI(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  model?: string | null
): Promise<string> {
  const chosenModel = model?.trim() || AI_DEFAULT_MODELS.openai

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: chosenModel,
      temperature: 0.3,
      max_tokens: 1024,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  })

  if (!res.ok) {
    const msg =
      res.status === 429
        ? "OpenAI rate limit reached (429). Wait a moment or check your OpenAI usage limits."
        : res.status === 401 || res.status === 403
        ? "OpenAI API key was rejected. Check your key in Settings."
        : `OpenAI request failed (${res.status}).`
    throw new AiProviderError(msg, res.status)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new AiProviderError("OpenAI returned an empty response.")
  return text
}
