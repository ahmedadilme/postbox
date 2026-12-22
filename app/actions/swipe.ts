"use server"

import { db } from "@/lib/db"
import { swipeConfig, swipeCheckout, team, teamMember } from "@/lib/db/schema"
import { count, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { requireAdmin, logAdminAction } from "@/lib/admin"
import { getUserAndTeam } from "@/lib/team"
import { encrypt, decrypt } from "@/lib/encryption"
import { getPlan } from "@/lib/billing/plans"
import {
  createSwipePaymentLink,
  getSwipeAccessToken,
  getSwipePaymentStatus,
  type SwipeCurrency,
  type SwipeEnvironment,
} from "@/lib/billing/swipe"

export interface AdminSwipeConfigSummary {
  configured: boolean
  environment: SwipeEnvironment
  baseUrl: string
  clientId: string
  secretHint: string | null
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

export async function adminGetSwipeOverview(): Promise<{
  config: AdminSwipeConfigSummary
  checkouts: SwipeCheckoutRecord[]
}> {
  await requireAdmin()
  const row = await getRawSwipeConfig()

  const config: AdminSwipeConfigSummary = row
    ? {
        configured: true,
        environment: row.environment === "development" ? "development" : "production",
        baseUrl: row.baseUrl ?? "",
        clientId: row.clientId,
        secretHint: row.secretHint,
        webhookSecretHint: row.webhookSecretHint,
        currency: row.currency === "MVR" ? "MVR" : "USD",
        mvrPerUsd: row.mvrPerUsd,
        enabled: row.enabled,
      }
    : {
        configured: false,
        environment: "production",
        baseUrl: "",
        clientId: "",
        secretHint: null,
        webhookSecretHint: null,
        currency: "USD",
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
  environment: SwipeEnvironment
  baseUrl?: string
  clientId: string
  clientSecret?: string
  webhookSecret?: string
  currency: SwipeCurrency
  mvrPerUsd: string
  enabled: boolean
}): Promise<AdminSwipeConfigSummary> {
  const admin = await requireAdmin()
  const existing = await getRawSwipeConfig()

  const clientId = input.clientId.trim()
  if (!clientId) throw new Error("Client ID is required")

  const newSecret = input.clientSecret?.trim()
  if (!newSecret && !existing) {
    throw new Error("Client Secret is required")
  }

  const encryptedClientSecret = newSecret ? encrypt(newSecret) : existing!.encryptedClientSecret
  const secretHint = newSecret ? `••••${newSecret.slice(-4)}` : existing!.secretHint

  const newWebhookSecret = input.webhookSecret?.trim()
  const encryptedWebhookSecret = newWebhookSecret
    ? encrypt(newWebhookSecret)
    : existing?.encryptedWebhookSecret ?? null
  const webhookSecretHint = newWebhookSecret
    ? `••••${newWebhookSecret.slice(-4)}`
    : existing?.webhookSecretHint ?? null

  const rateNum = Number.parseFloat(input.mvrPerUsd)
  const mvrPerUsd = Number.isFinite(rateNum) && rateNum > 0 ? rateNum.toFixed(2) : "15.42"
  const baseUrl = input.baseUrl?.trim() || null

  if (existing) {
    await db
      .update(swipeConfig)
      .set({
        environment: input.environment,
        baseUrl,
        clientId,
        encryptedClientSecret,
        secretHint,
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
      environment: input.environment,
      baseUrl,
      clientId,
      encryptedClientSecret,
      secretHint,
      encryptedWebhookSecret,
      webhookSecretHint,
      currency: input.currency,
      mvrPerUsd,
      enabled: input.enabled,
    })
  }

  await logAdminAction(admin.id, "swipe_config_updated", "swipe_config", clientId, {
    environment: input.environment,
    currency: input.currency,
    enabled: input.enabled,
  })

  revalidatePath("/admin/payments")
  revalidatePath("/pricing")

  return {
    configured: true,
    environment: input.environment,
    baseUrl: baseUrl ?? "",
    clientId,
    secretHint,
    webhookSecretHint,
    currency: input.currency,
    mvrPerUsd,
    enabled: input.enabled,
  }
}

export async function adminTestSwipeConnection(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin()
  const row = await getRawSwipeConfig()
  if (!row) return { ok: false, message: "Save your Swipe Client ID and Secret first." }

  try {
    await getSwipeAccessToken({
      environment: row.environment === "development" ? "development" : "production",
      baseUrl: row.baseUrl,
      clientId: row.clientId,
      clientSecret: decrypt(row.encryptedClientSecret),
    })
    return { ok: true, message: "Successfully authenticated with Swipe OAuth2." }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Swipe authentication failed." }
  }
}

export async function getPublicSwipeAvailability(): Promise<{ enabled: boolean; currency: SwipeCurrency }> {
  const row = await getRawSwipeConfig()
  if (!row || !row.enabled) return { enabled: false, currency: "USD" }
  return { enabled: true, currency: row.currency === "MVR" ? "MVR" : "USD" }
}

export async function createSwipeUpgradeCheckout(planId: string): Promise<{
  checkoutId: number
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
  if (!row || !row.enabled) {
    throw new Error("Swipe payments are not enabled yet.")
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
  const currency: SwipeCurrency = row.currency === "MVR" ? "MVR" : "USD"
  const rate = Number.parseFloat(row.mvrPerUsd) || 15.42
  const amount = currency === "MVR" ? Number((usdAmount * rate).toFixed(2)) : Number(usdAmount.toFixed(2))

  const payment = await createSwipePaymentLink(
    {
      environment: row.environment === "development" ? "development" : "production",
      baseUrl: row.baseUrl,
      clientId: row.clientId,
      clientSecret: decrypt(row.encryptedClientSecret),
    },
    {
      amount,
      currency,
      description: `Postbox ${plan.name} plan (${seatCount} ${seatCount === 1 ? "seat" : "seats"})`,
    }
  )

  if (!payment.payment_url) {
    throw new Error("Swipe did not return a payment_url for this checkout.")
  }

  const [created] = await db
    .insert(swipeCheckout)
    .values({
      teamId: currentTeam.id,
      userId: user.id,
      planId,
      seatCount,
      amount: amount.toFixed(2),
      currency,
      swipePaymentId: payment.id,
      swipeReference: payment.reference ?? null,
      paymentUrl: payment.payment_url,
      status: payment.status || "PENDING",
    })
    .returning()

  return {
    checkoutId: created.id,
    paymentUrl: payment.payment_url,
    swipePaymentId: payment.id,
    reference: payment.reference ?? null,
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
    throw new Error("Checkout not found")
  }

  if (checkout.status === "COMPLETED") {
    return { status: "COMPLETED", planId: checkout.planId }
  }

  const row = await getRawSwipeConfig()
  if (!row) throw new Error("Swipe is not configured")

  const remote = await getSwipePaymentStatus(
    {
      environment: row.environment === "development" ? "development" : "production",
      baseUrl: row.baseUrl,
      clientId: row.clientId,
      clientSecret: decrypt(row.encryptedClientSecret),
    },
    checkout.swipePaymentId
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
