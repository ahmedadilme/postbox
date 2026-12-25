"use server"

import { db } from "@/lib/db"
import { swipeConfig, swipeCheckout, team, teamMember } from "@/lib/db/schema"
import { count, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { requireAdmin, logAdminAction } from "@/lib/admin"
import { getUserAndTeam } from "@/lib/team"
import { encrypt, decrypt } from "@/lib/encryption"
import { getPlan } from "@/lib/billing/plans"
import {
  createCheckoutHubSession,
  getCheckoutHubSession,
  getCheckoutHubUrl,
  testCheckoutHubApiKey,
  type SwipeCurrency,
} from "@/lib/billing/swipe"

export interface AdminSwipeConfigSummary {
  configured: boolean
  hubUrl: string
  apiKeyHint: string | null
  webhookSecretHint: string | null
  currency: SwipeCurrency
  mvrPerUsd: string
  enabled: boolean
}

export interface SwipeCheckoutRecord {
  id: number
  teamId: string
  teamName: string | null
  planId: string
  seatCount: number
  amount: string
  currency: string
  sessionId: string | null
  externalOrderId: string | null
  swipePaymentId: string
  swipeReference: string | null
  status: string
  createdAt: string
  completedAt: string | null
}

async function getRawSwipeConfig() {
  const [row] = await db.select().from(swipeConfig).limit(1)
  return row ?? null
}

async function getOriginUrl(): Promise<string> {
  const envUrl = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "")
  if (envUrl) return envUrl
  try {
    const h = await headers()
    const host = h.get("x-forwarded-host") ?? h.get("host")
    const proto = h.get("x-forwarded-proto") ?? "https"
    if (host) return `${proto}://${host}`
  } catch {
    // ignore outside request context
  }
  return "http://localhost:3000"
}

export async function adminGetSwipeOverview(): Promise<{
  config: AdminSwipeConfigSummary
  checkouts: SwipeCheckoutRecord[]
}> {
  await requireAdmin()
  const row = await getRawSwipeConfig()

  const config: AdminSwipeConfigSummary = row
    ? {
        configured: Boolean(row.encryptedApiKey),
        hubUrl: getCheckoutHubUrl(row.hubUrl),
        apiKeyHint: row.apiKeyHint ?? null,
        webhookSecretHint: row.webhookSecretHint ?? null,
        currency: row.currency === "USD" ? "USD" : "MVR",
        mvrPerUsd: row.mvrPerUsd,
        enabled: row.enabled,
      }
    : {
        configured: false,
        hubUrl: "https://checkout.boliflow.com",
        apiKeyHint: null,
        webhookSecretHint: null,
        currency: "MVR",
        mvrPerUsd: "15.42",
        enabled: true,
      }

  const rows = await db
    .select({
      id: swipeCheckout.id,
      teamId: swipeCheckout.teamId,
      teamName: team.name,
      planId: swipeCheckout.planId,
      seatCount: swipeCheckout.seatCount,
      amount: swipeCheckout.amount,
      currency: swipeCheckout.currency,
      sessionId: swipeCheckout.sessionId,
      externalOrderId: swipeCheckout.externalOrderId,
      swipePaymentId: swipeCheckout.swipePaymentId,
      swipeReference: swipeCheckout.swipeReference,
      status: swipeCheckout.status,
      createdAt: swipeCheckout.createdAt,
      completedAt: swipeCheckout.completedAt,
    })
    .from(swipeCheckout)
    .leftJoin(team, eq(team.id, swipeCheckout.teamId))
    .orderBy(desc(swipeCheckout.createdAt))
    .limit(25)

  return {
    config,
    checkouts: rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      completedAt: r.completedAt ? r.completedAt.toISOString() : null,
    })),
  }
}

export async function adminSaveSwipeConfig(input: {
  hubUrl?: string
  apiKey?: string
  webhookSecret?: string
  currency: SwipeCurrency
  mvrPerUsd: string
  enabled: boolean
}): Promise<AdminSwipeConfigSummary> {
  const admin = await requireAdmin()
  const existing = await getRawSwipeConfig()

  const newApiKey = input.apiKey?.trim()
  if (!newApiKey && !existing?.encryptedApiKey) {
    throw new Error("Boliflow Checkout API Key (bf_live_...) is required")
  }

  const encryptedApiKey = newApiKey ? encrypt(newApiKey) : existing!.encryptedApiKey
  const apiKeyHint = newApiKey ? `••••${newApiKey.slice(-4)}` : existing!.apiKeyHint

  const newWebhookSecret = input.webhookSecret?.trim()
  const encryptedWebhookSecret = newWebhookSecret
    ? encrypt(newWebhookSecret)
    : existing?.encryptedWebhookSecret ?? null
  const webhookSecretHint = newWebhookSecret
    ? `••••${newWebhookSecret.slice(-4)}`
    : existing?.webhookSecretHint ?? null

  const hubUrl = getCheckoutHubUrl(input.hubUrl)
  const rateNum = Number.parseFloat(input.mvrPerUsd)
  const mvrPerUsd = Number.isFinite(rateNum) && rateNum > 0 ? rateNum.toFixed(2) : "15.42"

  if (existing) {
    await db
      .update(swipeConfig)
      .set({
        hubUrl,
        encryptedApiKey,
        apiKeyHint,
        encryptedWebhookSecret,
        webhookSecretHint,
        currency: input.currency,
        mvrPerUsd,
        enabled: input.enabled,
        updatedAt: new Date(),
      })
      .where(eq(swipeConfig.id, existing.id))
  } else {
    await db.insert(swipeConfig).values({
      hubUrl,
      encryptedApiKey,
      apiKeyHint,
      encryptedWebhookSecret,
      webhookSecretHint,
      currency: input.currency,
      mvrPerUsd,
      enabled: input.enabled,
    })
  }

  await logAdminAction(admin.id, "swipe_config_updated", "swipe_config", hubUrl, {
    currency: input.currency,
    enabled: input.enabled,
  })

  revalidatePath("/admin/payments")
  revalidatePath("/pricing")

  return {
    configured: true,
    hubUrl,
    apiKeyHint: apiKeyHint ?? null,
    webhookSecretHint,
    currency: input.currency,
    mvrPerUsd,
    enabled: input.enabled,
  }
}

export async function adminTestSwipeConnection(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin()
  const row = await getRawSwipeConfig()
  if (!row?.encryptedApiKey) {
    return { ok: false, message: "Save your Boliflow Checkout API Key first." }
  }
  return testCheckoutHubApiKey({
    hubUrl: row.hubUrl,
    apiKey: decrypt(row.encryptedApiKey),
  })
}

export async function getPublicSwipeAvailability(): Promise<{ enabled: boolean; currency: SwipeCurrency }> {
  const row = await getRawSwipeConfig()
  if (!row || !row.enabled || !row.encryptedApiKey) return { enabled: false, currency: "MVR" }
  return { enabled: true, currency: row.currency === "USD" ? "USD" : "MVR" }
}

export async function createSwipeUpgradeCheckout(planId: string): Promise<{
  checkoutId: number
  sessionId: string
  paymentUrl: string
  swipePaymentId: string
  reference: string | null
  amount: string
  currency: SwipeCurrency
}> {
  if (planId !== "pro" && planId !== "team") {
    throw new Error("Only Pro and Team plans support self-upgrade checkout.")
  }

  const { user, team: currentTeam } = await getUserAndTeam()
  const row = await getRawSwipeConfig()
  if (!row || !row.enabled || !row.encryptedApiKey) {
    throw new Error("Swipe Checkout is not configured yet.")
  }

  const plan = getPlan(planId)
  let seatCount = 1
  if (planId === "team") {
    const [memberRow] = await db
      .select({ total: count() })
      .from(teamMember)
      .where(eq(teamMember.teamId, currentTeam.id))
    seatCount = Math.max(1, Number(memberRow?.total ?? 1))
  }

  const usdAmount = (plan.price / 100) * seatCount
  const currency: SwipeCurrency = row.currency === "USD" ? "USD" : "MVR"
  const rate = Number.parseFloat(row.mvrPerUsd) || 15.42
  const amount = currency === "MVR" ? Number((usdAmount * rate).toFixed(2)) : Number(usdAmount.toFixed(2))

  const origin = await getOriginUrl()
  const externalOrderId = `postbox_${currentTeam.id.slice(0, 8)}_${Date.now()}`

  const session = await createCheckoutHubSession(
    { hubUrl: row.hubUrl, apiKey: decrypt(row.encryptedApiKey) },
    {
      amount,
      currency,
      description: `Postbox ${plan.name} Plan (${seatCount} ${seatCount === 1 ? "seat" : "seats"})`,
      externalOrderId,
      returnUrl: `${origin}/pricing`,
      cancelUrl: `${origin}/pricing?cancelled=1`,
      metadata: {
        team_id: currentTeam.id,
        user_id: user.id,
        plan: planId,
        seats: seatCount,
      },
    }
  )

  const [created] = await db
    .insert(swipeCheckout)
    .values({
      teamId: currentTeam.id,
      userId: user.id,
      planId,
      seatCount,
      amount: amount.toFixed(2),
      currency,
      sessionId: session.session_id,
      externalOrderId,
      swipePaymentId: session.swipe_payment_id || session.session_id,
      swipeReference: session.reference ?? session.short_code ?? null,
      paymentUrl: session.checkout_url,
      status: session.status || "PENDING",
    })
    .returning()

  return {
    checkoutId: created.id,
    sessionId: session.session_id,
    paymentUrl: session.checkout_url,
    swipePaymentId: session.swipe_payment_id || session.session_id,
    reference: session.reference ?? session.short_code ?? null,
    amount: amount.toFixed(2),
    currency,
  }
}

export async function completeSwipeCheckoutInternal(params: {
  checkoutId: number
  webhookEventId?: string | null
}) {
  const [checkout] = await db
    .select()
    .from(swipeCheckout)
    .where(eq(swipeCheckout.id, params.checkoutId))
    .limit(1)
  if (!checkout) return null

  if (checkout.status !== "COMPLETED") {
    await db
      .update(swipeCheckout)
      .set({
        status: "COMPLETED",
        completedAt: new Date(),
        ...(params.webhookEventId ? { webhookEventId: params.webhookEventId } : {}),
      })
      .where(eq(swipeCheckout.id, checkout.id))
  }

  await db
    .update(team)
    .set({ plan: checkout.planId })
    .where(eq(team.id, checkout.teamId))

  revalidatePath("/pricing")
  revalidatePath("/")
  revalidatePath("/settings")
  revalidatePath("/admin")
  return checkout
}

async function syncCheckoutRecord(checkout: typeof swipeCheckout.$inferSelect) {
  if (checkout.status === "COMPLETED") {
    return { status: "COMPLETED", planId: checkout.planId }
  }

  const row = await getRawSwipeConfig()
  if (!row?.encryptedApiKey) throw new Error("Swipe Checkout is not configured")

  const targetSessionId = checkout.sessionId || checkout.swipePaymentId
  const remote = await getCheckoutHubSession(
    { hubUrl: row.hubUrl, apiKey: decrypt(row.encryptedApiKey) },
    targetSessionId,
    true
  )

  if (remote.status === "COMPLETED") {
    await completeSwipeCheckoutInternal({ checkoutId: checkout.id })
    return { status: "COMPLETED", planId: checkout.planId }
  }

  if (remote.status !== checkout.status) {
    await db
      .update(swipeCheckout)
      .set({ status: remote.status })
      .where(eq(swipeCheckout.id, checkout.id))
  }

  return { status: remote.status, planId: checkout.planId }
}

export async function syncSwipeCheckoutStatus(checkoutId: number): Promise<{
  status: string
  planId: string
}> {
  const { team: currentTeam } = await getUserAndTeam()
  const [checkout] = await db
    .select()
    .from(swipeCheckout)
    .where(eq(swipeCheckout.id, checkoutId))
    .limit(1)

  if (!checkout || checkout.teamId !== currentTeam.id) {
    throw new Error("Checkout session not found")
  }

  return syncCheckoutRecord(checkout)
}

export async function syncSwipeCheckoutBySessionId(sessionId: string): Promise<{
  status: string
  planId: string
} | null> {
  const { team: currentTeam } = await getUserAndTeam()
  const [checkout] = await db
    .select()
    .from(swipeCheckout)
    .where(eq(swipeCheckout.sessionId, sessionId))
    .limit(1)

  if (!checkout || checkout.teamId !== currentTeam.id) {
    return null
  }

  return syncCheckoutRecord(checkout)
}
