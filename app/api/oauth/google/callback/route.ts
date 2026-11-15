import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { mailAccount } from "@/lib/db/schema"
import { encrypt } from "@/lib/encryption"
import { getUserAndTeam } from "@/lib/team"

export async function GET(request: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
  const code = request.nextUrl.searchParams.get("code")
  const state = request.nextUrl.searchParams.get("state")
  const expectedState = request.cookies.get("postbox_oauth_state")?.value

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/app?oauth_error=invalid_state`)
  }

  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/app?oauth_error=not_configured`)
  }

  try {
    const { user, team } = await getUserAndTeam()
    const redirectUri = `${origin}/api/oauth/google/callback`
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    })
    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/app?oauth_error=token_exchange`)
    }
    const tokens = (await tokenRes.json()) as {
      access_token: string
      refresh_token?: string
      expires_in: number
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })
    if (!profileRes.ok) {
      return NextResponse.redirect(`${origin}/app?oauth_error=profile`)
    }
    const profile = (await profileRes.json()) as { email: string; name?: string }

    await db.insert(mailAccount).values({
      teamId: team.id,
      userId: user.id,
      displayName: profile.name || profile.email,
      emailAddress: profile.email,
      incomingProtocol: "imap",
      incomingHost: "imap.gmail.com",
      incomingPort: 993,
      incomingSecure: true,
      incomingUsername: profile.email,
      incomingPassword: encrypt("oauth"),
      smtpHost: "smtp.gmail.com",
      smtpPort: 465,
      smtpSecure: true,
      smtpUsername: profile.email,
      smtpPassword: encrypt("oauth"),
      authType: "oauth",
      oauthProvider: "google",
      oauthAccessToken: encrypt(tokens.access_token),
      oauthRefreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : null,
      oauthTokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
    })

    const res = NextResponse.redirect(`${origin}/app?oauth_connected=google`)
    res.cookies.delete("postbox_oauth_state")
    return res
  } catch {
    return NextResponse.redirect(`${origin}/app?oauth_error=failed`)
  }
}
