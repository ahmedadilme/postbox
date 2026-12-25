import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { swipeConfig, swipeCheckout } from "@/lib/db/schema"
import { eq, or } from "drizzle-orm"
import { decrypt } from "@/lib/encryption"
import { verifySwipeWebhookSignature } from "@/lib/billing/swipe"
import { completeSwipeCheckoutInternal } from "@/app/actions/swipe"

interface CheckoutHubWebhookPayload {
  eventType?: string
  data?: {
    session_id?: string
    swipe_payment_id?: string
    swipe_reference?: string
    external_order_id?: string
    transaction_id?: string
    transaction_code?: string
    status?: string
    amount?: number
    currency?: string
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  const [configRow] = await db.select().from(swipeConfig).limit(1)

  if (!configRow) {
    return NextResponse.json({ error: "Swipe Checkout is not configured" }, { status: 400 })
  }

  const webhookId = req.headers.get("webhook-id")
  const webhookTimestamp = req.headers.get("webhook-timestamp")
  const webhookSignature = req.headers.get("webhook-signature")

  if (configRow.encryptedWebhookSecret) {
    const check = verifySwipeWebhookSignature({
      secret: decrypt(configRow.encryptedWebhookSecret),
      webhookId,
      webhookTimestamp,
      webhookSignature,
      rawBody,
    })
    if (!check.ok) {
      return NextResponse.json({ error: check.reason }, { status: 401 })
    }
  }

  let payload: CheckoutHubWebhookPayload
  try {
    payload = JSON.parse(rawBody) as CheckoutHubWebhookPayload
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
  }

  const d = payload.data
  if (!d) {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const sessionId = d.session_id?.trim()
  const paymentId = (d.swipe_payment_id ?? d.transaction_id)?.trim()
  const ref = (d.swipe_reference ?? d.transaction_code)?.trim()
  const extOrderId = d.external_order_id?.trim()
  const status = d.status?.toUpperCase()

  const predicates = [
    sessionId ? eq(swipeCheckout.sessionId, sessionId) : null,
    paymentId ? eq(swipeCheckout.swipePaymentId, paymentId) : null,
    ref ? eq(swipeCheckout.swipeReference, ref) : null,
    extOrderId ? eq(swipeCheckout.externalOrderId, extOrderId) : null,
  ].filter((p): p is NonNullable<typeof p> => p !== null)

  if (predicates.length === 0) {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const [checkout] = await db
    .select()
    .from(swipeCheckout)
    .where(predicates.length === 1 ? predicates[0] : or(...predicates))
    .limit(1)

  if (!checkout) {
    return NextResponse.json({ ok: true, unmatched: true })
  }

  if (status === "COMPLETED" || payload.eventType === "checkout.session.completed") {
    await completeSwipeCheckoutInternal({ checkoutId: checkout.id, webhookEventId: webhookId })
  } else if (status === "EXPIRED" || status === "CANCELLED") {
    await db
      .update(swipeCheckout)
      .set({ status, ...(webhookId ? { webhookEventId: webhookId } : {}) })
      .where(eq(swipeCheckout.id, checkout.id))
  }

  return NextResponse.json({ ok: true, checkoutId: checkout.id, status: status ?? checkout.status })
}
