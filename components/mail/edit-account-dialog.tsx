"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateAccount, testExistingAccountConnection } from "@/app/actions/accounts"
import type { MailAccount } from "@/lib/mail/types"
import { toast } from "sonner"
import { Loader2, Save, CheckCircle2, AlertCircle } from "lucide-react"
import { SignatureManager } from "./signature-manager"

export function EditAccountDialog({
  account,
  open,
  onOpenChange,
  onSaved,
}: {
  account: MailAccount | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [displayName, setDisplayName] = useState("")
  const [emailAddress, setEmailAddress] = useState("")
  const [incomingProtocol, setIncomingProtocol] = useState<"imap" | "pop3">("imap")
  const [incomingHost, setIncomingHost] = useState("")
  const [incomingPort, setIncomingPort] = useState(993)
  const [incomingSecure, setIncomingSecure] = useState(true)
  const [incomingUsername, setIncomingUsername] = useState("")
  const [incomingPassword, setIncomingPassword] = useState("")
  const [smtpHost, setSmtpHost] = useState("")
  const [smtpPort, setSmtpPort] = useState(465)
  const [smtpSecure, setSmtpSecure] = useState(true)
  const [smtpUsername, setSmtpUsername] = useState("")
  const [smtpPassword, setSmtpPassword] = useState("")

  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [signaturesOpen, setSignaturesOpen] = useState(false)

  useEffect(() => {
    if (account) {
      setDisplayName(account.displayName)
      setEmailAddress(account.emailAddress)
      setIncomingProtocol(account.incomingProtocol)
      setIncomingHost(account.incomingHost)
      setIncomingPort(account.incomingPort)
      setIncomingSecure(account.incomingSecure)
      setIncomingUsername(account.incomingUsername)
      setIncomingPassword("")
      setSmtpHost(account.smtpHost)
      setSmtpPort(account.smtpPort)
      setSmtpSecure(account.smtpSecure)
      setSmtpUsername(account.smtpUsername)
      setSmtpPassword("")
      setTestResult(null)
    }
  }, [account])

  const isOAuth = account?.authType === "oauth"

  async function handleTest() {
    if (!account) return
    setTesting(true)
    setTestResult(null)
    try {
      const res = await testExistingAccountConnection(account.id, {
        incomingProtocol,
        incomingHost,
        incomingPort,
        incomingSecure,
        incomingUsername,
        incomingPassword: incomingPassword || undefined,
        smtpHost,
        smtpPort,
        smtpSecure,
        smtpUsername,
        smtpPassword: smtpPassword || undefined,
      })
      setTestResult(res)
    } catch {
      setTestResult({ ok: false, message: "Could not reach server." })
    } finally {
      setTesting(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!account) return
    setSaving(true)
    try {
      await updateAccount(account.id, {
        displayName,
        emailAddress,
        ...(isOAuth
          ? {}
          : {
              incomingProtocol,
              incomingHost,
              incomingPort,
              incomingSecure,
              incomingUsername,
              ...(incomingPassword ? { incomingPassword } : {}),
              smtpHost,
              smtpPort,
              smtpSecure,
              smtpUsername,
              ...(smtpPassword ? { smtpPassword } : {}),
            }),
      })
      toast.success("Account updated")
      onOpenChange(false)
      onSaved()
    } catch {
      toast.error("Could not update account")
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit {account?.emailAddress}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="editDisplayName">Display name</Label>
                <Input
                  id="editDisplayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="editEmail">Email</Label>
                <Input
                  id="editEmail"
                  type="email"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  disabled={isOAuth}
                  className={isOAuth ? "text-muted-foreground" : undefined}
                  required
                />
              </div>
            </div>

            {isOAuth ? (
              <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
                This account is connected via OAuth ({account?.oauthProvider ?? "provider"}). Server settings and tokens are managed automatically.
              </div>
            ) : (
              <>
                <Separator />

                <div>
                  <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Incoming Server
                  </h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editIncomingProtocol">Protocol</Label>
                      <Select
                        value={incomingProtocol}
                        onValueChange={(v) => setIncomingProtocol((v as "imap" | "pop3") || "imap")}
                      >
                        <SelectTrigger id="editIncomingProtocol" className="w-full justify-between">
                          <SelectValue>{incomingProtocol === "imap" ? "IMAP" : "POP3"}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="imap">IMAP</SelectItem>
                          <SelectItem value="pop3" disabled>POP3 (not supported yet)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2 sm:col-span-2">
                      <Label htmlFor="editIncomingHost">Server host</Label>
                      <Input
                        id="editIncomingHost"
                        value={incomingHost}
                        onChange={(e) => setIncomingHost(e.target.value)}
                        placeholder="imap.example.com"
                        required
                      />
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editIncomingPort">Port</Label>
                      <Input
                        id="editIncomingPort"
                        type="number"
                        value={incomingPort}
                        onChange={(e) => setIncomingPort(Number(e.target.value))}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editIncomingUser">Username</Label>
                      <Input
                        id="editIncomingUser"
                        value={incomingUsername}
                        onChange={(e) => setIncomingUsername(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editIncomingPass">Password</Label>
                      <Input
                        id="editIncomingPass"
                        type="password"
                        value={incomingPassword}
                        onChange={(e) => setIncomingPassword(e.target.value)}
                        placeholder="Keep existing"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                  <label className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={incomingSecure}
                      onChange={(e) => setIncomingSecure(e.target.checked)}
                    />
                    Use SSL/TLS for incoming mail
                  </label>
                </div>

                <Separator />

                <div>
                  <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Outgoing Server (SMTP)
                  </h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-2 sm:col-span-2">
                      <Label htmlFor="editSmtpHost">SMTP host</Label>
                      <Input
                        id="editSmtpHost"
                        value={smtpHost}
                        onChange={(e) => setSmtpHost(e.target.value)}
                        placeholder="smtp.example.com"
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editSmtpPort">Port</Label>
                      <Input
                        id="editSmtpPort"
                        type="number"
                        value={smtpPort}
                        onChange={(e) => setSmtpPort(Number(e.target.value))}
                        required
                      />
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editSmtpUser">Username</Label>
                      <Input
                        id="editSmtpUser"
                        value={smtpUsername}
                        onChange={(e) => setSmtpUsername(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="editSmtpPass">Password</Label>
                      <Input
                        id="editSmtpPass"
                        type="password"
                        value={smtpPassword}
                        onChange={(e) => setSmtpPassword(e.target.value)}
                        placeholder="Keep existing"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                  <label className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={smtpSecure}
                      onChange={(e) => setSmtpSecure(e.target.checked)}
                    />
                    Use SSL/TLS for outgoing mail
                  </label>
                </div>

                {testResult && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                      testResult.ok
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}
              </>
            )}

            <Separator />

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
              <div>
                <p className="text-sm font-medium">Signatures</p>
                <p className="text-xs text-muted-foreground">Create multiple rich-text signatures, choose a default, and switch while composing.</p>
              </div>
              <Button type="button" variant="outline" onClick={() => setSignaturesOpen(true)} disabled={!account}>
                Manage signatures
              </Button>
            </div>

            <DialogFooter className="gap-2 sm:justify-between">
              <div>
                {!isOAuth && (
                  <Button type="button" variant="outline" onClick={handleTest} disabled={testing || saving}>
                    {testing && <Loader2 className="h-4 w-4 animate-spin" />}
                    Test connection
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={saving || testing}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <Save className="h-4 w-4" />
                  Save
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {account && (
        <SignatureManager
          accountId={account.id}
          open={signaturesOpen}
          onOpenChange={setSignaturesOpen}
          onSaved={onSaved}
        />
      )}
    </>
  )
}
