import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { pushSubscription } from "@/lib/db/schema"
import { and, eq } from "drizzle-orm"
import { getUserAndTeam } from "@/lib/team"

export async function POST(request: NextRequest) {
  try {
    const { user, team } = await getUserAndTeam()
    const body = (await request.json()) as {
      endpoint?: string
      keys?: { p256dh?: string; auth?: string }
    }
    const endpoint = body?.endpoint?.trim()
    const p256dh = body?.keys?.p256dh?.trim()
    const auth = body?.keys?.auth?.trim()
    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json({ error: "Invalid push subscription" }, { status: 400 })
    }

    await db
      .insert(pushSubscription)
      .values({
        teamId: team.id,
        userId: user.id,
        endpoint,
        p256dh,
        auth,
      })
      .onConflictDoUpdate({
        target: pushSubscription.endpoint,
        set: { teamId: team.id, userId: user.id, p256dh, auth },
      })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { user } = await getUserAndTeam()
    const body = (await request.json()) as { endpoint?: string }
    const endpoint = body?.endpoint?.trim()
    if (!endpoint) return NextResponse.json({ error: "Endpoint required" }, { status: 400 })

    await db
      .delete(pushSubscription)
      .where(and(eq(pushSubscription.userId, user.id), eq(pushSubscription.endpoint, endpoint)))

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}
