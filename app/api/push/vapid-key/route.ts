import { NextResponse } from "next/server"
import { getVapidPublicKey, isVapidConfigured } from "@/lib/push/vapid"

export async function GET() {
  return NextResponse.json({
    enabled: isVapidConfigured(),
    publicKey: getVapidPublicKey(),
  })
}
