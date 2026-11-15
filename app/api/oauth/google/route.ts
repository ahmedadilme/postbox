import { NextRequest, NextResponse } from "next/server"
import { randomBytes } from "node:crypto"
import { getUserAndTeam } from "@/lib/team"

export async function GET(request: NextRequest) {
  await getUserAndTeam()
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.json({ error: "Google OAuth is not configured" }, { status: 503 })
  }

  const state = randomBytes(24).toString("hex")
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
  const redirectUri = `${origin}/api/oauth/google/callback`

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://mail.google.com/ https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile",
    access_type: "offline",
    prompt: "consent",
    state,
  })

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
  res.cookies.set("postbox_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    maxAge: 600,
    path: "/",
  })
  return res
}
