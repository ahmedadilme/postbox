"use client"

import { useEffect, useState } from "react"
import useSWR from "swr"
import { getMemberRoleInfo, getMembers, getTeamAuditLog, updateTeam, inviteMember, removeMember } from "@/app/actions/team"
import { getAccounts } from "@/app/actions/accounts"
import type { MailAccount } from "@/lib/mail/types"
import { EditAccountDialog } from "@/components/mail/edit-account-dialog"
import { getAiSettings, saveAiSettings, deleteAiSettings } from "@/app/actions/ai"
import { AI_DEFAULT_MODELS, AI_PROVIDER_LABELS, type AiProvider } from "@/lib/ai/types"
import { getMyPlanUpgradeRequest } from "@/app/actions/upgrade-requests"
import { getPlan } from "@/lib/billing/plans"
import { PLANS } from "@/lib/billing/plans"
import { can, type Role } from "@/lib/permissions"
import { PlanRequestButton } from "@/components/pricing/plan-request-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { toast } from "sonner"
import { ArrowLeft, Loader2, Mail, Settings, Users, CreditCard, ScrollText, Sparkles, ShieldCheck, Trash2 } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

type Tab = "general" | "members" | "billing" | "accounts" | "ai" | "audit"

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>("general")

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const t = params.get("tab")
    if (t === "ai" || t === "general" || t === "members" || t === "billing" || t === "accounts" || t === "audit") {
      setTab(t)
    }
  }, [])
  const { data: roleInfo } = useSWR("role-info", () => getMemberRoleInfo())
  const { data: members = [], mutate: mutateMembers } = useSWR("members", () => getMembers())
  const { data: accounts = [], mutate: mutateAccounts } = useSWR("accounts", () => getAccounts())
  const { data: auditLogs = [], isLoading: auditLogsLoading } = useSWR(roleInfo?.role === "admin" ? "team-audit-log" : null, () => getTeamAuditLog())

  const role = roleInfo?.role ?? "member"
  const team = roleInfo?.team
  const plan = team ? getPlan(team.plan) : null

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "general", label: "General", icon: <Settings className="h-4 w-4" /> },
    { id: "members", label: "Members", icon: <Users className="h-4 w-4" /> },
    { id: "billing", label: "Billing", icon: <CreditCard className="h-4 w-4" /> },
    { id: "accounts", label: "Email Accounts", icon: <Mail className="h-4 w-4" /> },
    { id: "ai", label: "AI (BYOK)", icon: <Sparkles className="h-4 w-4" /> },
    ...(roleInfo?.role === "admin" ? [{ id: "audit" as const, label: "Audit log", icon: <ScrollText className="h-4 w-4" /> }] : []),
  ]

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-12 items-center gap-3 border-b border-border px-4">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-sm font-semibold text-foreground">Settings</h1>
      </header>

      <div className="flex flex-1">
        {/* Sidebar tabs */}
        <nav className="hidden w-56 shrink-0 border-r border-border p-3 md:block">
          <div className="flex flex-col gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors",
                  tab === t.id
                    ? "bg-accent font-medium text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "general" && <GeneralTab role={role} team={team} />}
          {tab === "members" && (
            <MembersTab role={role} members={members} team={team} mutateMembers={mutateMembers} />
          )}
          {tab === "billing" && <BillingTab role={role} team={team} plan={plan} />}
          {tab === "accounts" && <AccountsTab accounts={accounts} onSaved={() => void mutateAccounts()} />}
          {tab === "ai" && <AiByokTab />}
          {tab === "audit" && role === "admin" && <AuditTab logs={auditLogs} loading={auditLogsLoading} />}
        </div>
      </div>
    </div>
  )
}

function AuditTab({ logs, loading }: { logs: Awaited<ReturnType<typeof getTeamAuditLog>>; loading: boolean }) {
  const labels: Record<string, string> = {
    invitation_created: "Created an invitation",
    invitation_accepted: "Joined the team",
    member_removed: "Removed a team member",
    account_added: "Added an email account",
    account_removed: "Removed an email account",
    draft_shared: "Shared a draft",
    draft_unshared: "Stopped sharing a draft",
    plan_upgrade_requested: "Requested a plan upgrade",
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="text-lg font-semibold text-foreground">Team audit log</h2>
      <p className="mb-6 text-sm text-muted-foreground">Recent membership, account, and shared draft changes.</p>
      <div className="divide-y divide-border rounded-lg border border-border">
        {loading ? <p className="p-4 text-sm text-muted-foreground">Loading activity…</p> : logs.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No team activity has been recorded yet.</p>
        ) : logs.map((log) => {
          const email = typeof log.metadata === "object" && log.metadata !== null && "emailAddress" in log.metadata
            ? String(log.metadata.emailAddress)
            : typeof log.metadata === "object" && log.metadata !== null && "email" in log.metadata
              ? String(log.metadata.email)
              : typeof log.metadata === "object" && log.metadata !== null && "name" in log.metadata
                ? String(log.metadata.name)
                : null
          return (
            <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
              <div>
                <p className="text-sm text-foreground"><span className="font-medium">{log.actorName || log.actorEmail}</span> {labels[log.action] ?? log.action}{email ? `: ${email}` : ""}</p>
                <p className="text-xs text-muted-foreground">{log.actorEmail}</p>
              </div>
              <time className="text-xs text-muted-foreground" dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString()}</time>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function GeneralTab({ role, team }: { role: Role; team: { id: string; name: string; slug: string } | undefined }) {
  const [name, setName] = useState(team?.name ?? "")
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    try {
      await updateTeam({ name: name.trim() })
      toast.success("Team name updated")
    } catch (e: any) {
      toast.error(e?.message ?? "Could not update")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h2 className="text-lg font-semibold text-foreground">General</h2>
      <p className="mb-6 text-sm text-muted-foreground">Manage your team name and preferences.</p>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="teamName">Team name</Label>
          <Input
            id="teamName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!can(role, "update-settings")}
          />
        </div>

        {team?.slug && (
          <div className="flex flex-col gap-2">
            <Label>Team slug</Label>
            <Input value={team.slug} disabled className="text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Used in URLs and API references.</p>
          </div>
        )}

        {can(role, "update-settings") && (
          <Button onClick={handleSave} disabled={saving} className="self-start">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        )}
      </div>
    </div>
  )
}

function MembersTab({
  role,
  members,
  team,
  mutateMembers,
}: {
  role: Role
  members: { id: number; userId: string; role: string; name: string; email: string }[]
  team: { id: string; name: string } | undefined
  mutateMembers: () => void
}) {
  const [inviteEmail, setInviteEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [inviteLink, setInviteLink] = useState("")

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setSending(true)
    try {
      const invitation = await inviteMember(inviteEmail.trim())
      setInviteLink(invitation.inviteUrl)
      try {
        await navigator.clipboard.writeText(invitation.inviteUrl)
        toast.success("Invite link copied. Share it with your teammate.")
      } catch {
        toast.success("Invite link created. Copy it below to share with your teammate.")
      }
      setInviteEmail("")
    } catch (err: any) {
      toast.error(err?.message ?? "Could not send invitation")
    } finally {
      setSending(false)
    }
  }

  async function handleRemove(memberId: number) {
    try {
      await removeMember(memberId)
      mutateMembers()
      toast.success("Member removed")
    } catch {
      toast.error("Could not remove member")
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h2 className="text-lg font-semibold text-foreground">Members</h2>
      <p className="mb-6 text-sm text-muted-foreground">Manage who has access to this team.</p>

      {can(role, "invite-member") && (
        <div className="mb-6 space-y-2">
          <form onSubmit={handleInvite} className="flex gap-2">
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@example.com"
              className="flex-1"
            />
            <Button type="submit" disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create invite
            </Button>
          </form>
          {inviteLink && (
            <div className="flex gap-2">
              <Input aria-label="Invitation link" value={inviteLink} readOnly />
              <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(inviteLink).then(
                () => toast.success("Invite link copied"),
                () => toast.error("Could not copy the invite link"),
              )}>
                Copy link
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">Links expire after 7 days and can be shared with the invited email address only.</p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
            <div>
              <p className="text-sm font-medium text-foreground">{m.name}</p>
              <p className="text-xs text-muted-foreground">{m.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{m.role}</span>
              {can(role, "remove-member") && m.role !== "admin" && (
                <button
                  onClick={() => handleRemove(m.id)}
                  className="text-xs text-destructive hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function BillingTab({
  role,
  team,
  plan,
}: {
  role: Role
  team: { id: string; plan: string; name: string } | undefined
  plan: { id: string; name: string; price: number } | null
}) {
  const { data: pendingRequest, mutate: mutateRequest } = useSWR(team ? ["plan-upgrade-request", team.id] : null, () => getMyPlanUpgradeRequest())
  if (!team || !plan) return null

  const planRank: Record<string, number> = { free: 0, pro: 1, team: 2, enterprise: 3 }
  const upgradeOptions = PLANS.filter((candidate) =>
    (candidate.id === "pro" || candidate.id === "team") && (planRank[candidate.id] ?? -1) > (planRank[plan.id] ?? 0),
  )

  return (
    <div className="mx-auto max-w-lg">
      <h2 className="text-lg font-semibold text-foreground">Billing</h2>
      <p className="mb-6 text-sm text-muted-foreground">Manage your subscription and plan.</p>

      <p className="mb-6 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
        Paid plans are activated by request during early access. There is no automatic charge.
      </p>

      <Card className="mb-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Current plan</p>
            <p className="text-2xl font-bold text-foreground">{plan.name}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">
              {plan.id === "free" ? "Free" : "No active subscription"}
            </p>
          </div>
        </div>
      </Card>

      {pendingRequest ? (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
          <p className="font-medium text-foreground">Upgrade request pending</p>
          <p className="mt-1 text-muted-foreground">Your request for the {getPlan(pendingRequest.requestedPlan).name} plan was sent to the Postbox admin on {new Date(pendingRequest.createdAt).toLocaleDateString()}.</p>
        </div>
      ) : upgradeOptions.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Choose an upgrade. A team admin can request changes, and the Postbox admin will review it.</p>
          {role === "admin" ? upgradeOptions.map((option) => (
            <div key={option.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">{option.name}</p>
                <p className="text-xs text-muted-foreground">${(option.price / 100).toFixed(0)}{option.id === "team" ? " per member" : ""} / month</p>
              </div>
              <PlanRequestButton planId={option.id} signedIn onRequested={() => { void mutateRequest() }} />
            </div>
          )) : <p className="rounded-lg border border-border p-3 text-sm text-muted-foreground">Ask a team admin to request a plan change.</p>}
        </div>
      ) : null}
    </div>
  )
}

function AccountsTab({ accounts, onSaved }: { accounts: MailAccount[]; onSaved: () => void }) {
  const [editing, setEditing] = useState<MailAccount | null>(null)

  return (
    <div className="mx-auto max-w-lg">
      <h2 className="text-lg font-semibold text-foreground">Email Accounts</h2>
      <p className="mb-6 text-sm text-muted-foreground">Email accounts connected to this team.</p>

      {accounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No accounts connected.{' '}
          <Link href="/" className="text-primary hover:underline">
            Add one from the dashboard
          </Link>
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {accounts.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{a.displayName}</p>
                <p className="text-xs text-muted-foreground">{a.emailAddress}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(a)}>
                Edit
              </Button>
            </div>
          ))}
        </div>
      )}
      <EditAccountDialog
        account={editing}
        open={editing !== null}
        onOpenChange={(open) => { if (!open) setEditing(null) }}
        onSaved={onSaved}
      />
    </div>
  )
}

function AiByokTab() {
  const { data: settings, mutate } = useSWR("ai-settings", () => getAiSettings())
  const [provider, setProvider] = useState<AiProvider>("gemini")
  const [model, setModel] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    if (settings?.provider) setProvider(settings.provider)
    if (settings?.model) setModel(settings.model)
  }, [settings?.provider, settings?.model])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await saveAiSettings({ provider, model, apiKey: apiKey || undefined })
      setApiKey("")
      await mutate()
      toast.success(`Saved ${AI_PROVIDER_LABELS[provider]} BYOK key`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save AI settings")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setRemoving(true)
    try {
      await deleteAiSettings()
      setApiKey("")
      setModel("")
      await mutate()
      toast.success("AI key removed")
    } catch {
      toast.error("Failed to remove AI key")
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h2 className="text-base font-semibold text-foreground">AI Assistant (Bring Your Own Key)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect your own Gemini, OpenAI, or Anthropic API key to enable thread summaries, quick replies, and compose assist.
        </p>
      </div>

      <Card className="p-5">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ai-provider">Provider</Label>
            <select
              id="ai-provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value as AiProvider)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-key">
              API Key {settings?.configured && settings.keyHint ? `(saved: ${settings.keyHint})` : ""}
            </Label>
            <Input
              id="ai-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={settings?.configured ? "Enter a new key to replace the saved key" : "Paste your provider API key"}
              autoComplete="off"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-model">Model (optional)</Label>
            <Input
              id="ai-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={`Default: ${AI_DEFAULT_MODELS[provider]}`}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {settings?.configured ? "Update AI settings" : "Save AI key"}
            </Button>
            {settings?.configured && (
              <Button type="button" variant="outline" onClick={handleDelete} disabled={removing}>
                {removing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                Remove key
              </Button>
            )}
          </div>
        </form>
      </Card>

      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-medium text-foreground">Local-only &amp; encrypted at rest</p>
          <p>
            Your key is encrypted with AES-256-GCM on your server, is never logged or sent back to the browser, and never leaves your server except in direct API requests to your chosen provider. You pay your provider directly; Postbox charges $0.
          </p>
        </div>
      </div>
    </div>
  )
}
