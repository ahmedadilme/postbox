import "server-only"
import crypto from "node:crypto"

export type SwipeEnvironment = "production" | "development"
export type SwipeCurrency = "USD" | "MVR"

export interface SwipeRuntimeConfig {
  environment: SwipeEnvironment
  baseUrl?: string | null
  clientId: string
  clientSecret: string
}

export interface SwipePaymentResponse {
  id: string
  amount: number
  currency: string
  status: "PENDING" | "COMPLETED" | "EXPIRED" | "CANCELLED"
  reference?: string
  short_code?: string
  qr_data?: string
  payment_url?: string
  created_at?: string
}

export function getSwipeBaseUrl(config: Pick<SwipeRuntimeConfig, "environment" | "baseUrl">): string {
  const custom = config.baseUrl?.trim().replace(/\/+$/, "")
  if (custom) return custom
  return config.environment === "development"
    ? "https://merchant-api.swipeapp.dev"
    : "https://merchants-api.swipe.mv"
}

export async function getSwipeAccessToken(config: SwipeRuntimeConfig): Promise<string> {
  const baseUrl = getSwipeBaseUrl(config)
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })

  const res = await fetch(`${baseUrl}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  })

  if (!res.ok) {
    let detail = ""
    try {
      const err = (await res.json()) as { error_description?: string; detail?: string; error?: string }
      detail = err.error_description || err.detail || err.error || ""
    } catch {
      // ignore non-JSON body
    }
    throw new Error(`Swipe OAuth failed (${res.status})${detail ? `: ${detail}` : ""}`)
  }

  const data = (await res.json()) as { access_token?: string }
  if (!data.access_token) throw new Error("Swipe OAuth did not return an access_token")
  return data.access_token
}

export async function createSwipePaymentLink(
  config: SwipeRuntimeConfig,
  params: { amount: number; currency: SwipeCurrency; description: string }
): Promise<SwipePaymentResponse> {
  const token = await getSwipeAccessToken(config)
  const baseUrl = getSwipeBaseUrl(config)

  const res = await fetch(`${baseUrl}/api/v1/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amount: Number(params.amount.toFixed(2)),
      currency: params.currency,
      type: "LINK",
      description: params.description,
    }),
    cache: "no-store",
  })

  if (!res.ok) {
    let detail = ""
    try {
      const err = (await res.json()) as { detail?: string; type?: string }
      detail = err.detail || err.type || ""
    } catch {
      // ignore
    }
    throw new Error(`Swipe payment creation failed (${res.status})${detail ? `: ${detail}` : ""}`)
  }

  return (await res.json()) as SwipePaymentResponse
}

export async function getSwipePaymentStatus(
  config: SwipeRuntimeConfig,
  paymentId: string
): Promise<SwipePaymentResponse> {
  const token = await getSwipeAccessToken(config)
  const baseUrl = getSwipeBaseUrl(config)

  const res = await fetch(`${baseUrl}/api/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`Swipe status check failed (${res.status})`)
  }

  return (await res.json()) as SwipePaymentResponse
}

/**
 * Verifies Standard Webhooks signatures per BML Swipe (`signing.go`):
 * HMAC-SHA256(secret without `whsec_` prefix, `${webhookId}.${webhookTimestamp}.${rawBody}`)
 * formatted as `v1,<base64>`.
 */
export function verifySwipeWebhookSignature(params: {
  secret: string
  webhookId: string | null
  webhookTimestamp: string | null
  webhookSignature: string | null
  rawBody: string
  maxSkewSeconds?: number
}): { ok: true } | { ok: false; reason: string } {
  const { secret, webhookId, webhookTimestamp, webhookSignature, rawBody, maxSkewSeconds = 300 } = params
  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { ok: false, reason: "Missing required Standard Webhooks headers" }
  }

  const tsSec = Number.parseInt(webhookTimestamp.trim(), 10)
  if (!Number.isFinite(tsSec)) {
    return { ok: false, reason: "Invalid webhook-timestamp header" }
  }

  const nowSec = Math.floor(Date.now() / 1000)
  if (Math.abs(nowSec - tsSec) > maxSkewSeconds) {
    return { ok: false, reason: "Webhook timestamp outside tolerance" }
  }

  const cleanSecret = secret.replace(/^whsec_/, "")
  const expectedB64 = crypto
    .createHmac("sha256", cleanSecret)
    .update(`${webhookId}.${webhookTimestamp}.${rawBody}`)
    .digest("base64")
  const expectedBuf = Buffer.from(expectedB64, "utf8")

  const candidates = webhookSignature.split(",").map((c) => c.trim().replace(/^v1,/, "")).filter(Boolean)
  for (const candidate of candidates) {
    const candBuf = Buffer.from(candidate, "utf8")
    if (candBuf.length === expectedBuf.length && crypto.timingSafeEqual(candBuf, expectedBuf)) {
      return { ok: true }
    }
  }

  return { ok: false, reason: "Invalid webhook signature" }
}
