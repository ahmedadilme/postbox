"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

const SHORTCUT_GROUPS = [
  {
    title: "Navigation",
    items: [
      { keys: ["j"], description: "Next message" },
      { keys: ["k"], description: "Previous message" },
      { keys: ["/"], description: "Focus search" },
      { keys: ["Esc"], description: "Unfocus search / input" },
      { keys: ["?"], description: "Show keyboard shortcuts" },
    ],
  },
  {
    title: "Message Actions",
    items: [
      { keys: ["c"], description: "Compose new message" },
      { keys: ["r"], description: "Reply" },
      { keys: ["a"], description: "Reply all" },
      { keys: ["f"], description: "Forward" },
      { keys: ["e"], description: "Archive (or Not spam)" },
      { keys: ["s"], description: "Star / unstar" },
      { keys: ["u"], description: "Mark read / unread" },
      { keys: ["#", "Delete"], description: "Delete / move to trash" },
    ],
  },
  {
    title: "Go to Folder",
    items: [
      { keys: ["g", "i"], description: "Inbox" },
      { keys: ["g", "s"], description: "Sent" },
      { keys: ["g", "d"], description: "Drafts" },
      { keys: ["g", "p"], description: "Spam" },
      { keys: ["g", "a"], description: "Archive" },
      { keys: ["g", "t"], description: "Trash" },
    ],
  },
]

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Single-key shortcuts work when no text field is focused.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 py-2 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</h3>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li key={item.description} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-foreground">{item.description}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k, idx) => (
                        <span key={k} className="inline-flex items-center gap-1">
                          {idx > 0 && group.title === "Go to Folder" && (
                            <span className="text-[10px] text-muted-foreground">then</span>
                          )}
                          {idx > 0 && group.title !== "Go to Folder" && (
                            <span className="text-[10px] text-muted-foreground">/</span>
                          )}
                          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
                            {k}
                          </kbd>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
