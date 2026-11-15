"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { MailMessage, MailAccount, MailLabel, Attachment } from "@/lib/mail/types"
import { formatFullDate, initials, formatBytes } from "@/lib/mail/format"
import { triggerOneClickUnsubscribe, setFollowUp } from "@/app/actions/messages"
import { aiSummarizeThread, aiSuggestReplies, getAiSettings } from "@/app/actions/ai"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmailHtmlFrame } from "./email-html-frame"
import { toast } from "sonner"
import {
  Reply,
  ReplyAll,
  Forward,
  Archive,
  Trash2,
  Star,
  Flag,
  MailOpen,
  Mail as MailIcon,
  Paperclip,
  MoreHorizontal,
  Mails,
  Clock,
  ChevronDown,
  Tag,
  Inbox,
  Folder,
  Eye,
  Download,
  MailX,
  BellRing,
  Sparkles,
  Loader2,
} from "lucide-react"
import type { SidebarCustomFolder } from "./mail-sidebar"
import { SnoozePicker } from "./snooze-picker"
import { MessageComments } from "./message-comments"
import { MessageAssignment } from "./message-assignment"
import { MessageActivity } from "./message-activity"

export function ReadingPane({
  message,
  threadMessages = [],
  accounts,
  onReply,
  onReplyAll,
  onForward,
  onArchive,
  onDelete,
  onToggleStar,
  onToggleFlag,
  onToggleRead,
  onSnooze,
  onUnsnooze,
  onEditDraft,
  customFolders = [],
  onMoveToCustomFolder,
  labels,
  onToggleLabel,
  onAssignmentChanged,
  onQuickReply,
}: {
  message: MailMessage | null
  threadMessages?: MailMessage[]
  accounts: MailAccount[]
  onReply: () => void
  onReplyAll: () => void
  onForward: () => void
  onArchive: () => void
  onDelete: () => void
  onToggleStar: () => void
  onToggleFlag: () => void
  onToggleRead: () => void
  onSnooze?: (until: Date) => void
  onUnsnooze?: () => void
  onEditDraft?: () => void
  customFolders?: SidebarCustomFolder[]
  onMoveToCustomFolder?: (folderId: number) => void
  labels: MailLabel[]
  onToggleLabel: (labelId: number, add: boolean) => void
  onAssignmentChanged: () => void
  onQuickReply?: (replyText: string) => void
}) {
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null)
  const [unsubscribing, setUnsubscribing] = useState(false)
  const [unsubscribedId, setUnsubscribedId] = useState<number | null>(null)

  function isPreviewableAttachment(att: Attachment) {
    return /^image\/|^application\/pdf$|^text\/|^application\/json$/i.test(att.mimeType)
  }

  async function handleUnsubscribe(targetMessageId: number) {
    setUnsubscribing(true)
    try {
      const res = await triggerOneClickUnsubscribe(targetMessageId)
      if (res.mode === "one-click") {
        setUnsubscribedId(targetMessageId)
        toast.success("Unsubscribed from this mailing list")
      } else if (res.target) {
        window.open(res.target, "_blank", "noopener,noreferrer")
        setUnsubscribedId(targetMessageId)
      } else {
        toast.error("No unsubscribe link found for this message")
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not unsubscribe")
    } finally {
      setUnsubscribing(false)
    }
  }

  const { data: aiSettings } = useSWR("ai-settings", () => getAiSettings())
  const [aiSummary, setAiSummary] = useState<{ summary: string; keyPoints: string[]; providerLabel: string } | null>(null)
  const [aiReplies, setAiReplies] = useState<string[]>([])
  const [aiRepliesProvider, setAiRepliesProvider] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState<"summary" | "replies" | null>(null)
  const [aiNoKey, setAiNoKey] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  async function handleSummarize() {
    if (!message) return
    setAiLoading("summary")
    setAiError(null)
    setAiNoKey(false)
    try {
      const res = await aiSummarizeThread(message.id)
      if (!res.ok) {
        if (res.code === "NO_KEY") setAiNoKey(true)
        else setAiError(res.error)
        return
      }
      setAiSummary({ summary: res.summary, keyPoints: res.keyPoints, providerLabel: res.providerLabel })
    } finally {
      setAiLoading(null)
    }
  }

  async function handleSuggestReplies() {
    if (!message) return
    setAiLoading("replies")
    setAiError(null)
    setAiNoKey(false)
    try {
      const res = await aiSuggestReplies(message.id)
      if (!res.ok) {
        if (res.code === "NO_KEY") setAiNoKey(true)
        else setAiError(res.error)
        return
      }
      setAiReplies(res.replies)
      setAiRepliesProvider(res.providerLabel)
    } finally {
      setAiLoading(null)
    }
  }

  useEffect(() => {
    setAiSummary(null)
    setAiReplies([])
    setAiRepliesProvider(null)
    setAiNoKey(false)
    setAiError(null)
    if (!message) {
      setExpandedIds(new Set())
      return
    }
    const next = new Set<number>([message.id])
    const lastId = threadMessages.at(-1)?.id
    if (lastId) next.add(lastId)
    for (const item of threadMessages) {
      if (!item.isRead) next.add(item.id)
    }
    setExpandedIds(next)
  }, [message?.id, threadMessages])

  function toggleThreadItem(id: number) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (!message) {
    return (
      <div className="hidden flex-1 flex-col items-center justify-center gap-3 bg-muted/30 md:flex">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Mails className="h-7 w-7 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">Select a message to read</p>
        <p className="max-w-xs text-center text-xs text-muted-foreground">
          Choose a conversation from the list to view its contents here.
        </p>
      </div>
    )
  }

  const account = accounts.find((a) => a.id === message.accountId)

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 flex shrink-0 items-center gap-1 border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
        {message.folderType === "drafts" ? (
          <Button variant="ghost" size="sm" className="gap-2" onClick={onEditDraft}>
            <Reply className="h-4 w-4" />
            <span>Edit draft</span>
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="sm" className="gap-2" onClick={onReply}>
              <Reply className="h-4 w-4" />
              <span className="hidden sm:inline">Reply</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-2" onClick={onReplyAll}>
              <ReplyAll className="h-4 w-4" />
              <span className="hidden lg:inline">Reply all</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-2" onClick={onForward}>
              <Forward className="h-4 w-4" />
              <span className="hidden lg:inline">Forward</span>
            </Button>
          </>
        )}
        <Separator orientation="vertical" className="mx-1 h-5" />
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onArchive} aria-label={message.folderType === "spam" ? "Move to inbox" : "Archive"}>
          {message.folderType === "spam" ? <Inbox className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onDelete} aria-label="Delete">
          <Trash2 className="h-4 w-4" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<button type="button" className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground" aria-label="Manage labels" />}
          >
            <Tag className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {labels.length ? labels.map((mailLabel) => {
              const applied = message.labels?.some((item) => item.id === mailLabel.id) ?? false
              return (
                <DropdownMenuItem key={mailLabel.id} onClick={() => onToggleLabel(mailLabel.id, !applied)}>
                  <span className="flex h-4 w-4 items-center justify-center text-xs">{applied ? "✓" : ""}</span>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: mailLabel.color }} />
                  {mailLabel.name}
                </DropdownMenuItem>
              )
            }) : <DropdownMenuItem disabled>Create a label first</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onToggleStar}
            aria-label={message.isStarred ? "Unstar" : "Star"}
          >
            <Star className={cn("h-4 w-4", message.isStarred && "fill-amber-400 text-amber-400")} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onToggleFlag}
            aria-label={message.isFlagged ? "Unflag" : "Flag"}
          >
            <Flag className={cn("h-4 w-4", message.isFlagged && "fill-destructive text-destructive")} />
          </Button>
          {onSnooze && (
            <SnoozePicker
              onSnooze={onSnooze}
              onUnsnooze={onUnsnooze}
              isSnoozed={!!message.snoozedUntil}
            >
              <Clock className="h-4 w-4" />
            </SnoozePicker>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    message.followUpAt && "text-primary"
                  )}
                  title={
                    message.followUpAt
                      ? `Follow-up reminder: ${new Date(message.followUpAt).toLocaleDateString()}`
                      : "Follow-up reminder"
                  }
                  aria-label="Follow-up reminder"
                />
              }
            >
              <BellRing className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {[
                { label: "In 2 days", days: 2 },
                { label: "In 5 days", days: 5 },
                { label: "In 1 week", days: 7 },
              ].map((opt) => (
                <DropdownMenuItem
                  key={opt.days}
                  onClick={async () => {
                    const until = new Date(Date.now() + opt.days * 86_400_000)
                    await setFollowUp(message.id, until)
                    toast.success(`Follow-up reminder set for ${opt.label.toLowerCase()}`)
                    onAssignmentChanged()
                  }}
                >
                  <BellRing className="h-4 w-4" />
                  {opt.label}
                </DropdownMenuItem>
              ))}
              {message.followUpAt && (
                <DropdownMenuItem
                  onClick={async () => {
                    await setFollowUp(message.id, null)
                    toast.success("Follow-up reminder cleared")
                    onAssignmentChanged()
                  }}
                >
                  <BellRing className="h-4 w-4 text-muted-foreground" />
                  Clear reminder
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<button type="button" className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground" aria-label="More actions" />}
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onToggleRead}>
                {message.isRead ? (
                  <>
                    <MailIcon className="h-4 w-4" />
                    Mark as unread
                  </>
                ) : (
                  <>
                    <MailOpen className="h-4 w-4" />
                    Mark as read
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onArchive}>
                {message.folderType === "spam" ? <Inbox className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                {message.folderType === "spam" ? "Not spam · move to inbox" : "Archive"}
              </DropdownMenuItem>
              {customFolders.length > 0 && onMoveToCustomFolder && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <Folder className="h-4 w-4" />
                    Move to folder
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {customFolders.map((cf) => (
                      <DropdownMenuItem key={cf.id} onClick={() => onMoveToCustomFolder(cf.id)}>
                        <Folder className="h-4 w-4 text-muted-foreground" />
                        {cf.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={onDelete}>
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <article className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <h1 className="break-words text-2xl font-normal tracking-tight text-foreground sm:text-[28px]">
              {message.subject || "(no subject)"}
            </h1>
            {threadMessages.length > 1 && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {threadMessages.length} messages
              </span>
            )}
          </div>

          {/* 5.3 BYOK AI Thread Summarization & Quick Replies */}
          <div className="mb-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                onClick={handleSummarize}
                disabled={aiLoading !== null}
              >
                {aiLoading === "summary" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-primary" />}
                Summarize
              </Button>
              {message.folderType !== "drafts" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1.5 text-xs"
                  onClick={handleSuggestReplies}
                  disabled={aiLoading !== null}
                >
                  {aiLoading === "replies" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-primary" />}
                  Quick replies
                </Button>
              )}
              {aiSettings?.configured && aiSettings.providerLabel ? (
                <span className="text-[11px] text-muted-foreground">
                  Using your {aiSettings.providerLabel} key
                </span>
              ) : (
                <Link href="/settings?tab=ai" className="text-[11px] text-primary hover:underline">
                  Configure BYOK AI
                </Link>
              )}
            </div>

            {aiNoKey && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs">
                <span className="text-muted-foreground">
                  No AI key configured yet. Add your own Gemini, OpenAI, or Anthropic key in Settings.
                </span>
                <Link href="/settings?tab=ai" className="font-medium text-primary hover:underline">
                  Open AI Settings →
                </Link>
              </div>
            )}

            {aiError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2 text-xs text-destructive">
                {aiError}
              </div>
            )}

            {aiSummary && (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5 text-xs">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">Thread Summary</span>
                  <span className="text-[11px] text-muted-foreground">Using your {aiSummary.providerLabel} key</span>
                </div>
                <p className="leading-relaxed text-foreground/90">{aiSummary.summary}</p>
                {aiSummary.keyPoints.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                    {aiSummary.keyPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {aiReplies.length > 0 && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">Suggested quick replies</span>
                  {aiRepliesProvider && (
                    <span className="text-[11px] text-muted-foreground">Using your {aiRepliesProvider} key</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {aiReplies.map((reply, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onQuickReply?.(reply)}
                      className="rounded-md border border-border bg-background px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {threadMessages.length > 1 ? (
            <div className="space-y-3">
              {threadMessages.map((item) => {
                const isExpanded = expandedIds.has(item.id)
                const itemAccount = accounts.find((a) => a.id === item.accountId)
                return (
                  <div key={item.id} className="rounded-lg border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => toggleThreadItem(item.id)}
                      className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-accent/40"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: itemAccount?.color ?? "#2563eb" }}
                        aria-hidden
                      >
                        {initials(item.fromName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">{item.fromName}</span>
                          <span className="text-xs text-muted-foreground">{formatFullDate(item.receivedAt)}</span>
                        </div>
                        {!isExpanded && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.preview || item.body}</p>
                        )}
                      </div>
                      <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
                    </button>
                    {isExpanded && (
                      <div className="border-t border-border px-4 pb-5 pt-4">
                        <div className="mb-4 text-xs text-muted-foreground">
                          <span>From: {item.fromAddress}</span> · <span>To: {item.toAddresses || "undisclosed recipients"}</span>
                          {item.ccAddresses ? <> · <span>Cc: {item.ccAddresses}</span></> : null}
                        </div>
                        {item.htmlBody ? (
                          <EmailHtmlFrame html={item.htmlBody} />
                        ) : (
                          <div className="whitespace-pre-wrap break-words text-[15px] leading-7 text-foreground">
                            {item.body || <span className="text-sm italic text-muted-foreground">This message has no text content.</span>}
                          </div>
                        )}
                        {item.attachments && item.attachments.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {item.attachments.map((a) => (
                              <div key={a.id} className="flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                                <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="max-w-40 truncate font-medium">{a.filename}</span>
                                <span className="text-muted-foreground">{formatBytes(a.size)}</span>
                                {isPreviewableAttachment(a) && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewAttachment(a)}
                                    className="ml-1 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                                    title={`Preview ${a.filename}`}
                                    aria-label={`Preview ${a.filename}`}
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <a
                                  href={`/api/attachments/${a.id}`}
                                  download={a.filename}
                                  className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                                  title={`Download ${a.filename}`}
                                  aria-label={`Download ${a.filename}`}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
          <>
          <div className="flex items-start gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: account?.color ?? "#2563eb" }}
              aria-hidden
            >
              {initials(message.fromName)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{message.fromName}</p>
                  <p className="truncate text-xs text-muted-foreground">{message.fromAddress}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatFullDate(message.receivedAt)}</span>
              </div>
              <details className="group mt-1 text-xs text-muted-foreground">
                <summary className="inline-flex max-w-full cursor-pointer list-none items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="truncate">to {message.toAddresses || "undisclosed recipients"}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                  <dt className="text-muted-foreground">From</dt>
                  <dd className="break-all text-foreground">{message.fromName} &lt;{message.fromAddress}&gt;</dd>
                  <dt className="text-muted-foreground">To</dt>
                  <dd className="break-all text-foreground">{message.toAddresses || "undisclosed recipients"}</dd>
                  {message.ccAddresses && <>
                    <dt className="text-muted-foreground">Cc</dt>
                    <dd className="break-all text-foreground">{message.ccAddresses}</dd>
                  </>}
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="text-foreground">{formatFullDate(message.receivedAt)}</dd>
                </dl>
              </details>
            </div>
          </div>

          {message.folderType !== "drafts" && (
            <div className="mt-3">
              <MessageAssignment
                messageId={message.id}
                assignedUserId={message.assignment?.userId ?? null}
                onChanged={onAssignmentChanged}
              />
            </div>
          )}

          <Separator className="my-6" />

          {message.listUnsubscribe && unsubscribedId !== message.id && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MailX className="h-4 w-4 shrink-0" />
                <span>This message is from a mailing list.</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={unsubscribing}
                onClick={() => void handleUnsubscribe(message.id)}
              >
                {unsubscribing ? "Unsubscribing…" : "Unsubscribe"}
              </Button>
            </div>
          )}

          {message.htmlBody ? (
            <EmailHtmlFrame html={message.htmlBody} />
          ) : (
            <div className="whitespace-pre-wrap break-words text-[15px] leading-7 text-foreground">
              {message.body || <span className="text-sm italic text-muted-foreground">This message has no text content.</span>}
            </div>
          )}

          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Paperclip className="h-3.5 w-3.5" />
                {message.attachments.length} attachment{message.attachments.length > 1 ? "s" : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                {message.attachments.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded bg-muted text-muted-foreground">
                      <Paperclip className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="max-w-40 truncate text-xs font-medium text-foreground">{a.filename}</p>
                      <p className="text-xs text-muted-foreground">{formatBytes(a.size)}</p>
                    </div>
                    <div className="ml-1 flex items-center gap-0.5">
                      {isPreviewableAttachment(a) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setPreviewAttachment(a)}
                          aria-label={`Preview ${a.filename}`}
                          title="Preview"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <a
                        href={`/api/attachments/${a.id}`}
                        download={a.filename}
                        aria-label={`Download ${a.filename}`}
                        title="Download"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </>
          )}
          {message.folderType !== "drafts" && <>
            <MessageComments messageId={message.id} />
            <MessageActivity messageId={message.id} />
          </>}
          <div className="mt-8 border-t border-border pt-5">
            <Button
              variant="outline"
              className="gap-2 rounded-full px-5"
              onClick={message.folderType === "drafts" ? onEditDraft : onReply}
            >
              <Reply className="h-4 w-4" /> {message.folderType === "drafts" ? "Edit draft" : "Reply"}
            </Button>
          </div>
        </article>
      </div>

      <Dialog open={previewAttachment !== null} onOpenChange={(open) => { if (!open) setPreviewAttachment(null) }}>
        <DialogContent className="flex max-h-[90svh] flex-col sm:max-w-3xl">
          <DialogHeader className="flex-row items-center justify-between gap-2 pr-6">
            <DialogTitle className="truncate text-sm">{previewAttachment?.filename}</DialogTitle>
            {previewAttachment && (
              <a
                href={`/api/attachments/${previewAttachment.id}`}
                download={previewAttachment.filename}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            )}
          </DialogHeader>
          {previewAttachment && (
            <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-muted/20 p-2">
              {/^image\//i.test(previewAttachment.mimeType) ? (
                <img
                  src={`/api/attachments/${previewAttachment.id}?inline=1`}
                  alt={previewAttachment.filename}
                  className="mx-auto max-h-[70svh] max-w-full rounded object-contain"
                />
              ) : /^application\/pdf$/i.test(previewAttachment.mimeType) ? (
                <object
                  data={`/api/attachments/${previewAttachment.id}?inline=1`}
                  type="application/pdf"
                  className="h-[70svh] w-full rounded"
                >
                  <p className="p-4 text-center text-xs text-muted-foreground">
                    PDF preview is not supported in this browser. Use the Download button above.
                  </p>
                </object>
              ) : (
                <iframe
                  title={previewAttachment.filename}
                  src={`/api/attachments/${previewAttachment.id}?inline=1`}
                  className="h-[65svh] w-full rounded border-0 bg-background"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
