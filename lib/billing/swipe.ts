import "server-only"
import crypto from "node:crypto"

export type SwipeEnvironment = "production" | "development"
export type SwipeCurrency = "USD" | "MVR"

export interface CheckoutHubConfig {
  hubUrl?: string | null
  apiKey: string
}

export interface CheckoutHubSessionResponse {
  session_id: string
  checkout_url: string
  swipe_payment_id: string
  short_code?: string
  reference?: string
  amount: number
  currency: string
  type: "QR" | "LINK" | "CONTACT"
  description?: string | null
  qr_data?: string | null
  payment_url?: string | null
  status: "PENDING" | "COMPLETED" | "EXPIRED" | "CANCELLED"
  external_order_id?: string | null
  return_url: string
  cancel_url?: string | null
  metadata?: Record<string, unknown>
  paid_at?: string | null
  created_at?: string
  updated_at?: string
}

export function getCheckoutHubUrl(hubUrl?: string | null): string {
  const custom = hubUrl?.trim().replace(/\/+$/, "")
  return custom || "https://checkout.boliflow.com"
}

export async function testCheckoutHubApiKey(config: CheckoutHubConfig): Promise<{ ok: boolean; message: string }> {
  const baseUrl = getCheckoutHubUrl(config.hubUrl)
  try {
    const res = await fetch(`${baseUrl}/api/v1/checkout/sessions/chk_test_auth_ping`, {
      headers: { Authorization: `Bearer ${config.apiKey}` },
      cache: "no-store",
    })
    if (res.status === 404 || res.ok) {
      return { ok: true, message: `Authenticated with ${baseUrl} successfully.` }
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, message: "Invalid or inactive Boliflow Checkout API key." }
    }
    return { ok: false, message: `Checkout Hub returned status ${res.status}.` }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? `Could not reach ${baseUrl}: ${err.message}` : "Could not reach Checkout Hub.",
    }
  }
}

export async function createCheckoutHubSession(
  config: CheckoutHubConfig,
  params: {
    amount: number
    currency: SwipeCurrency
    description: string
    externalOrderId: string
    returnUrl: string
    cancelUrl?: string
    metadata?: Record<string, unknown>
  }
): Promise<CheckoutHubSessionResponse> {
  const baseUrl = getCheckoutHubUrl(config.hubUrl)
  const res = await fetch(`${baseUrl}/api/v1/checkout/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      amount: Number(params.amount.toFixed(2)),
      currency: params.currency,
      type: "QR",
      description: params.description,
      external_order_id: params.externalOrderId,
      return_url: params.returnUrl,
      ...(params.cancelUrl ? { cancel_url: params.cancelUrl } : {}),
      ...(params.metadata ? { metadata: params.metadata } : {}),
    }),
    cache: "no-store",
  })

  if (!res.ok) {
    let detail = ""
    try {
      const err = (await res.json()) as { error?: string; detail?: string; message?: string }
      detail = err.error || err.detail || err.message || ""
    } catch {
      // ignore non-JSON body
    }
    throw new Error(`Checkout session creation failed (${res.status})${detail ? `: ${detail}` : ""}`)
  }

  return (await res.json()) as CheckoutHubSessionResponse
}

export async function getCheckoutHubSession(
  config: CheckoutHubConfig,
  sessionId: string,
  sync = true
): Promise<CheckoutHubSessionResponse> {
  const baseUrl = getCheckoutHubUrl(config.hubUrl)
  const url = `${baseUrl}/api/v1/checkout/sessions/${encodeURIComponent(sessionId)}${sync ? "?sync=true" : ""}`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.apiKey}` },
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`Checkout status check failed (${res.status})`)
  }

  return (await res.json()) as CheckoutHubSessionResponse
}

/**
 * Verifies Standard Webhooks signatures per Boliflow Swipe Checkout Hub (`signature.ts`):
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

  const tsTrimmed = webhookTimestamp.trim()
  const tsSec = Number.parseInt(tsTrimmed, 10)
  if (!Number.isFinite(tsSec) || String(tsSec) !== tsTrimmed) {
    return { ok: false, reason: "Invalid webhook-timestamp header" }
  }

  const nowSec = Math.floor(Date.now() / 1000)
  if (Math.abs(nowSec - tsSec) > maxSkewSeconds) {
    return { ok: false, reason: "Webhook timestamp outside tolerance" }
  }

  const cleanSecret = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret
  const expectedB64 = crypto
    .createHmac("sha256", Buffer.from(cleanSecret, "utf8"))
    .update(`${webhookId}.${tsTrimmed}.${rawBody}`)
    .digest("base64")
  const expectedBuf = Buffer.from(expectedB64, "utf8")

  for (const part of webhookSignature.split(",")) {
    const trimmed = part.trim()
    const candidate = trimmed.startsWith("v1,") ? trimmed.slice(3) : trimmed
    const candBuf = Buffer.from(candidate, "utf8")
    if (candBuf.length === expectedBuf.length && crypto.timingSafeEqual(candBuf, expectedBuf)) {
      return { ok: true }
    }
  }

  return { ok: false, reason: "Invalid webhook signature" }
}
