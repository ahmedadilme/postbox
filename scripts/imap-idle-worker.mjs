/**
 * Optional persistent IMAP IDLE worker (for VPS / Docker / Railway / Fly).
 * Watches connected IMAP accounts and triggers SYNC_ENDPOINT immediately
 * when new mail arrives, with automatic reconnect & fallback polling.
 */
import { ImapFlow } from "imapflow"
import pg from "pg"
import crypto from "node:crypto"

const endpoint = process.env.SYNC_ENDPOINT ?? "http://localhost:3000/api/sync"
const secret = process.env.SYNC_CRON_SECRET
const databaseUrl = process.env.DATABASE_URL
const encryptionKey = process.env.ENCRYPTION_KEY

if (!secret || !databaseUrl || !encryptionKey) {
  console.error("SYNC_CRON_SECRET, DATABASE_URL, and ENCRYPTION_KEY are required for sync:idle")
  process.exit(1)
}

function decryptSecret(encryptedText) {
  const [ivHex, authTagHex, cipherHex] = encryptedText.split(":")
  const key = Buffer.from(encryptionKey, "hex")
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"))
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"))
  return Buffer.concat([decipher.update(Buffer.from(cipherHex, "hex")), decipher.final()]).toString("utf8")
}

async function triggerSync(reason) {
  try {
    const res = await fetch(endpoint, {
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(4 * 60_000),
    })
    console.log(JSON.stringify({ event: "idle_sync_triggered", reason, status: res.status }))
  } catch (err) {
    console.error("IDLE sync trigger failed:", err instanceof Error ? err.message : err)
  }
}

async function watchAccount(acct) {
  while (true) {
    const client = new ImapFlow({
      host: acct.incomingHost,
      port: acct.incomingPort,
      secure: acct.incomingSecure,
      auth: acct.authType === "oauth" && acct.oauthAccessToken
        ? { user: acct.incomingUsername, accessToken: decryptSecret(acct.oauthAccessToken) }
        : { user: acct.incomingUsername, pass: decryptSecret(acct.incomingPassword) },
      logger: false,
    })

    try {
      await client.connect()
      const lock = await client.getMailboxLock("INBOX")
      client.on("exists", () => {
        void triggerSync(`exists:${acct.id}`)
      })
      try {
        while (client.usable) {
          await client.idle()
        }
      } finally {
        lock.release()
      }
    } catch (err) {
      console.error(`IMAP IDLE error for account ${acct.id}:`, err instanceof Error ? err.message : err)
    } finally {
      try {
        await client.logout()
      } catch {
        client.close()
      }
    }
    await new Promise((r) => setTimeout(r, 15_000))
  }
}

const pool = new pg.Pool({ connectionString: databaseUrl })
const { rows } = await pool.query(
  `SELECT "id", "incomingHost", "incomingPort", "incomingSecure", "incomingUsername", "incomingPassword", "authType", "oauthAccessToken"
   FROM "mail_account" WHERE "incomingProtocol" = 'imap'`,
)
await pool.end()

console.log(`Starting IMAP IDLE watchers for ${rows.length} account(s)`)
for (const acct of rows) {
  void watchAccount(acct)
}
// Fallback periodic sync every 5 minutes
setInterval(() => void triggerSync("fallback_interval"), 300_000)
