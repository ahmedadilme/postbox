"use client"

import { useState } from "react"
import useSWR from "swr"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { listRules, createRule, toggleRule, deleteRule, type RuleMatchField, type RuleActionType } from "@/app/actions/rules"
import type { MailLabel } from "@/lib/mail/types"
import { Trash2, Plus } from "lucide-react"
import { toast } from "sonner"

export function RulesDialog({
  open,
  onOpenChange,
  labels,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  labels: MailLabel[]
}) {
  const { data: rules = [], mutate } = useSWR(open ? "inbox-rules" : null, () => listRules())
  const [name, setName] = useState("")
  const [matchField, setMatchField] = useState<RuleMatchField>("from")
  const [matchValue, setMatchValue] = useState("")
  const [actionType, setActionType] = useState<RuleActionType>("star")
  const [actionLabelId, setActionLabelId] = useState<string>("")
  const [saving, setSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await createRule({
        name,
        matchField,
        matchValue,
        actionType,
        actionLabelId: actionType === "label" && actionLabelId ? Number(actionLabelId) : null,
      })
      setName("")
      setMatchValue("")
      await mutate()
      toast.success("Inbox rule created")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create rule")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Inbox rules & automations</DialogTitle>
          <DialogDescription>Automatically organize incoming messages during sync.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-3 rounded-md border border-border bg-muted/20 p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <Label htmlFor="rule-name" className="text-xs">Rule name</Label>
              <Input id="rule-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="VIP clients" className="mt-1 h-8 text-xs" required />
            </div>
            <div>
              <Label className="text-xs">When field</Label>
              <Select value={matchField} onValueChange={(v) => setMatchField((v as RuleMatchField) || "from")}>
                <SelectTrigger className="mt-1 h-8 w-full justify-between text-xs">
                  <SelectValue>
                    {{ from: "From contains", to: "To contains", subject: "Subject contains" }[matchField]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="from">From contains</SelectItem>
                  <SelectItem value="to">To contains</SelectItem>
                  <SelectItem value="subject">Subject contains</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <Label htmlFor="rule-match" className="text-xs">Match text</Label>
              <Input id="rule-match" value={matchValue} onChange={(e) => setMatchValue(e.target.value)} placeholder="@vip.com" className="mt-1 h-8 text-xs" required />
            </div>
            <div>
              <Label className="text-xs">Then action</Label>
              <Select value={actionType} onValueChange={(v) => setActionType((v as RuleActionType) || "star")}>
                <SelectTrigger className="mt-1 h-8 w-full justify-between text-xs">
                  <SelectValue>
                    {{ star: "Star message", mark_read: "Mark as read", archive: "Archive", trash: "Move to trash", label: "Apply label" }[actionType]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="star">Star message</SelectItem>
                  <SelectItem value="mark_read">Mark as read</SelectItem>
                  <SelectItem value="archive">Archive</SelectItem>
                  <SelectItem value="trash">Move to trash</SelectItem>
                  <SelectItem value="label">Apply label</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {actionType === "label" && (
            <div>
              <Label className="text-xs">Label</Label>
              <Select value={actionLabelId} onValueChange={(v) => setActionLabelId(v ?? "")}>
                <SelectTrigger className="mt-1 h-8 w-full justify-between text-xs">
                  <SelectValue placeholder="Choose label">
                    {labels.find((l) => String(l.id) === actionLabelId)?.name ?? "Choose label"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {labels.map((l) => (
                    <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button type="submit" size="sm" className="h-8 gap-1.5 text-xs" disabled={saving}>
            <Plus className="h-3.5 w-3.5" />
            Add rule
          </Button>
        </form>

        <div className="space-y-2">
          {rules.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No inbox rules yet.</p>
          ) : (
            rules.map((rule) => (
              <div key={rule.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{rule.name}</p>
                  <p className="truncate text-muted-foreground">
                    If <span className="font-mono">{rule.matchField}</span> includes &ldquo;{rule.matchValue}&rdquo; → {rule.actionType}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={rule.enabled}
                    onCheckedChange={async (checked) => {
                      await toggleRule(rule.id, checked)
                      await mutate()
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={async () => {
                      await deleteRule(rule.id)
                      await mutate()
                    }}
                    aria-label={`Delete ${rule.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
