import { AI_DEFAULT_MODELS, AiProviderError } from "../types"

async function postGenerateContent(
  apiKey: string,
  modelId: string,
  systemPrompt: string,
  userPrompt: string
): Promise<Response> {
  const cleanModel = modelId.replace(/^models\//i, "").trim()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent`

  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
    }),
  })
}

async function resolveFallbackFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
      headers: { "x-goog-api-key": apiKey },
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>
    }
    const candidates = (data.models ?? [])
      .filter((m) => m.name && m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name!.replace(/^models\//i, ""))
    return (
      candidates.find((n) => /gemini-.*flash/i.test(n) && !/lite|8b|image|tts/i.test(n)) ??
      candidates.find((n) => /gemini-/i.test(n)) ??
      null
    )
  } catch {
    return null
  }
}

export async function callGemini(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  model?: string | null
): Promise<string> {
  const customModel = model?.trim()
  let res = await postGenerateContent(apiKey, customModel || AI_DEFAULT_MODELS.gemini, systemPrompt, userPrompt)

  if (res.status === 404 && !customModel) {
    const fallbackModel = await resolveFallbackFlashModel(apiKey)
    if (fallbackModel) {
      res = await postGenerateContent(apiKey, fallbackModel, systemPrompt, userPrompt)
    }
  }

  if (!res.ok) {
    let detail = ""
    try {
      const errBody = (await res.json()) as { error?: { message?: string } }
      if (errBody?.error?.message) detail = ` ${errBody.error.message}`
    } catch {
      // ignore non-JSON error body
    }
    const msg =
      res.status === 429
        ? "Gemini rate limit reached (429). Wait a moment or check your Google AI Studio quota."
        : res.status === 401 || res.status === 403
        ? "Gemini API key was rejected. Check your key in Settings."
        : `Gemini request failed (${res.status}).${detail}`
    throw new AiProviderError(msg, res.status)
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim()
  if (!text) throw new AiProviderError("Gemini returned an empty response.")
  return text
}
