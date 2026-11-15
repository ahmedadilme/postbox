"use client"

import { useState } from "react"
import useSWR from "swr"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { listTemplates, createTemplate, deleteTemplate, type MailTemplateItem } from "@/app/actions/templates"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

export function TemplatesDialog({
  open,
  onOpenChange,
  onInsert,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onInsert?: (template: MailTemplateItem) => void
}) {
  const { data: templates = [], mutate } = useSWR(open ? "mail-templates" : null, () => listTemplates())
  const [name, setName] = useState("")
  const [subject, setSubject] = useState("")
  const [bodyText, setBodyText] = useState("")
  const [saving, setSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const escaped = bodyText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\r?\n/g, "<br>")
      await createTemplate({ name, subject, bodyHtml: escaped })
      setName("")
      setSubject("")
      setBodyText("")
      await mutate()
      toast.success("Template saved")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save template")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Templates & snippets</DialogTitle>
          <DialogDescription>
            Save canned replies. You can use <code className="rounded bg-muted px-1">{"{{first_name}}"}</code> or{" "}
            <code className="rounded bg-muted px-1">{"{{email}}"}</code> variables.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-2.5 rounded-md border border-border bg-muted/20 p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <Label htmlFor="tpl-name" className="text-xs">Template name</Label>
              <Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Quick follow-up" className="mt-1 h-8 text-xs" required />
            </div>
            <div>
              <Label htmlFor="tpl-subj" className="text-xs">Default subject (optional)</Label>
              <Input id="tpl-subj" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Following up" className="mt-1 h-8 text-xs" />
            </div>
          </div>
          <div>
            <Label htmlFor="tpl-body" className="text-xs">Body</Label>
            <textarea
              id="tpl-body"
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              rows={3}
              placeholder="Hi {{first_name}},&#10;&#10;Just checking in on..."
              className="mt-1 w-full rounded-md border border-input bg-background p-2 text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring"
              required
            />
          </div>
          <Button type="submit" size="sm" className="h-8 gap-1.5 text-xs" disabled={saving}>
            <Plus className="h-3.5 w-3.5" />
            Save template
          </Button>
        </form>

        <div className="space-y-2">
          {templates.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No templates saved yet.</p>
          ) : (
            templates.map((tpl) => (
              <div key={tpl.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{tpl.name}</p>
                  {tpl.subject && <p className="truncate text-muted-foreground">Subject: {tpl.subject}</p>}
                </div>
                <div className="flex items-center gap-1">
                  {onInsert && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        onInsert(tpl)
                        onOpenChange(false)
                      }}
                    >
                      Insert
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={async () => {
                      await deleteTemplate(tpl.id)
                      await mutate()
                    }}
                    aria-label={`Delete ${tpl.name}`}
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
