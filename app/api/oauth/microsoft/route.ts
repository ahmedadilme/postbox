import { NextRequest, NextResponse } from "next/server"
import { randomBytes } from "node:crypto"
import { getUserAndTeam } from "@/lib/team"

export async function GET(request: NextRequest) {
  await getUserAndTeam()
  const clientId = process.env.MICROSOFT_CLIENT_ID
  if (!clientId || !process.env.MICROSOFT_CLIENT_SECRET) {
    return NextResponse.json({ error: "Microsoft OAuth is not configured" }, { status: 503 })
  }

  const state = randomBytes(24).toString("hex")
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
  const redirectUri = `${origin}/api/oauth/microsoft/callback`
  const tenant = process.env.MICROSOFT_TENANT_ID || "common"

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://outlook.office.com/IMAP.AccessAsUser.All https://outlook.office.com/SMTP.Send offline_access User.Read",
    prompt: "consent",
    state,
  })

  const res = NextResponse.redirect(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?${params.toString()}`)
  res.cookies.set("postbox_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    maxAge: 600,
    path: "/",
  })
  return res
}
