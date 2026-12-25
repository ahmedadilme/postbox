"use client"

import { useEffect, useState } from "react"
import useSWR from "swr"
import { adminGetSwipeOverview, adminSaveSwipeConfig, adminTestSwipeConnection } from "@/app/actions/swipe"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { toast } from "sonner"
import { CheckCircle2, Copy, Loader2, Save, ShieldCheck, AlertCircle } from "lucide-react"
import type { SwipeCurrency } from "@/lib/billing/swipe"

export default function AdminSwipePaymentsPage() {
  const { data, mutate } = useSWR("admin-swipe-overview", () => adminGetSwipeOverview())
  const [hubUrl, setHubUrl] = useState("https://checkout.boliflow.com")
  const [apiKey, setApiKey] = useState("")
  const [webhookSecret, setWebhookSecret] = useState("")
  const [currency, setCurrency] = useState<SwipeCurrency>("MVR")
  const [mvrPerUsd, setMvrPerUsd] = useState("15.42")
  const [enabled, setEnabled] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [webhookUrl, setWebhookUrl] = useState("/api/webhooks/swipe")

  useEffect(() => {
    setWebhookUrl(`${window.location.origin}/api/webhooks/swipe`)
  }, [])

  useEffect(() => {
    if (!data?.config) return
    setHubUrl(data.config.hubUrl)
    setCurrency(data.config.currency)
    setMvrPerUsd(data.config.mvrPerUsd)
    setEnabled(data.config.enabled)
  }, [data?.config])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setTestResult(null)
    try {
      await adminSaveSwipeConfig({
        hubUrl,
        apiKey: apiKey || undefined,
        webhookSecret: webhookSecret || undefined,
        currency,
        mvrPerUsd,
        enabled,
      })
      setApiKey("")
      setWebhookSecret("")
      await mutate()
      toast.success("Boliflow Checkout Hub configuration saved")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save Checkout Hub settings")
    } finally {
      setSaving(false)
    }
  }

  async function handleTest() {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await adminTestSwipeConnection()
      setTestResult(res)
    } catch {
      setTestResult({ ok: false, message: "Connection test failed" })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-lg font-semibold text-foreground">Swipe Checkout Hub (checkout.boliflow.com)</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect your Boliflow Swipe Checkout Hub app API key and webhook secret so users can self-upgrade to Pro or Team.
        </p>
      </div>

      <Card className="p-5">
        <div className="mb-4 rounded-lg border border-border bg-muted/30 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">Webhook URL (register in Checkout Hub)</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Set this as <code className="text-foreground">webhook_url</code> when registering Postbox on{" "}
                <code className="text-foreground">checkout.boliflow.com</code>.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => {
                void navigator.clipboard.writeText(webhookUrl)
                toast.success("Webhook URL copied")
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy URL
            </Button>
          </div>
          <p className="mt-2 select-all break-all rounded bg-background px-2.5 py-1.5 font-mono text-xs text-foreground">
            {webhookUrl}
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hub-url">Checkout Hub URL</Label>
            <Input
              id="hub-url"
              value={hubUrl}
              onChange={(e) => setHubUrl(e.target.value)}
              placeholder="https://checkout.boliflow.com"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="hub-api-key">
                App API Key {data?.config.apiKeyHint ? `(saved: ${data.config.apiKeyHint})` : ""}
              </Label>
              <Input
                id="hub-api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={data?.config.configured ? "Leave blank to keep existing" : "bf_live_..."}
                autoComplete="off"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hub-wh-secret">
                Webhook Secret {data?.config.webhookSecretHint ? `(saved: ${data.config.webhookSecretHint})` : ""}
              </Label>
              <Input
                id="hub-wh-secret"
                type="password"
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                placeholder="whsec_..."
                autoComplete="off"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="swipe-currency">Checkout Currency</Label>
              <select
                id="swipe-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SwipeCurrency)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="MVR">MVR</option>
                <option value="USD">USD</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="swipe-rate">MVR per 1 USD</Label>
              <Input
                id="swipe-rate"
                value={mvrPerUsd}
                onChange={(e) => setMvrPerUsd(e.target.value)}
                placeholder="15.42"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Enable Swipe self-upgrade checkout on Pricing page</span>
          </label>

          {testResult && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                testResult.ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
              }`}
            >
              {testResult.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              <span>{testResult.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Checkout Hub settings
            </Button>
            <Button type="button" variant="outline" onClick={handleTest} disabled={testing || !data?.config.configured}>
              {testing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Test API key
            </Button>
          </div>
        </form>

        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
          <span>Your API key and webhook secret are encrypted at rest with AES-256-GCM.</span>
        </div>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Recent Checkout Sessions</h2>
        <div className="rounded-xl border border-border bg-card">
          {!data?.checkouts?.length ? (
            <p className="p-4 text-sm text-muted-foreground">No checkout sessions recorded yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {data.checkouts.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-foreground">
                      {c.teamName ?? c.teamId} · {c.planId.toUpperCase()} ({c.seatCount} {c.seatCount === 1 ? "seat" : "seats"})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Session: {c.sessionId ?? c.swipePaymentId}
                      {c.swipeReference ? ` · Ref: ${c.swipeReference}` : ""} · {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-foreground">
                      {c.amount} {c.currency}
                    </p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        c.status === "COMPLETED"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
