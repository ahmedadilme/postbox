import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { swipeConfig, swipeCheckout } from "@/lib/db/schema"
import { eq, or } from "drizzle-orm"
import { decrypt } from "@/lib/encryption"
import { verifySwipeWebhookSignature } from "@/lib/billing/swipe"
import { completeSwipeCheckoutInternal } from "@/app/actions/swipe"

interface SwipeWebhookPayload {
  eventType?: string
  data?: {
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
    return NextResponse.json({ error: "Swipe is not configured" }, { status: 400 })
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

  let payload: SwipeWebhookPayload
  try {
    payload = JSON.parse(rawBody) as SwipeWebhookPayload
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
  }

  const txId = payload.data?.transaction_id?.trim()
  const txCode = payload.data?.transaction_code?.trim()
  const status = payload.data?.status?.toUpperCase()

  if (!txId && !txCode) {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const matchCondition =
    txId && txCode
      ? or(eq(swipeCheckout.swipePaymentId, txId), eq(swipeCheckout.swipeReference, txCode))
      : txId
      ? eq(swipeCheckout.swipePaymentId, txId)
      : eq(swipeCheckout.swipeReference, txCode!)

  const [checkout] = await db
    .select()
    .from(swipeCheckout)
    .where(matchCondition)
    .limit(1)

  if (!checkout) {
    return NextResponse.json({ ok: true, unmatched: true })
  }

  if (status === "COMPLETED") {
    await completeSwipeCheckoutInternal({ checkoutId: checkout.id, webhookEventId: webhookId })
  } else if (status === "EXPIRED" || status === "CANCELLED") {
    await db
      .update(swipeCheckout)
      .set({ status, ...(webhookId ? { webhookEventId: webhookId } : {}) })
      .where(eq(swipeCheckout.id, checkout.id))
  }

  return NextResponse.json({ ok: true, checkoutId: checkout.id, status: status ?? checkout.status })
}
