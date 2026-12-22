import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, BookOpen, Mail } from "lucide-react"

export const metadata: Metadata = {
  title: "User Guide",
  description:
    "Step-by-step guide to using Postbox: connecting IMAP/SMTP accounts, configuring signatures, Split Inbox, Command Palette, and BYOK AI.",
}

const SECTIONS = [
  {
    id: "getting-started",
    title: "1. Signing In & Onboarding",
    steps: [
      "Visit your Postbox URL and click Get Started Free (/sign-up) or Sign in (/sign-in).",
      "Create your account with your name, email, and password.",
      "On first sign-in with no connected accounts, the Welcome to Postbox onboarding wizard guides you through connecting your first inbox (or click Skip for now).",
    ],
    images: [
      { src: "/guide/sign-in.png", alt: "Postbox Sign-in screen", caption: "Sign-in screen (/sign-in)" },
      { src: "/guide/onboarding.png", alt: "Postbox Onboarding wizard", caption: "First-run onboarding wizard" },
    ],
  },
  {
    id: "accounts",
    title: "2. Adding & Updating Email Accounts",
    steps: [
      "Click Add account in the sidebar (or press Ctrl/Cmd+K → Add mail account).",
      "Type your email address (Gmail, Outlook, iCloud, Fastmail, Yahoo, or custom) to auto-detect IMAP and SMTP host, port, and TLS settings, then click Test connection and Add account.",
      "To update an existing account's password, incoming/outgoing server, or port later, go to Settings → Email Accounts (or the account menu in the sidebar) and click Edit. Leave password fields blank to keep your existing encrypted password.",
    ],
    images: [
      { src: "/guide/add-account.png", alt: "Add mail account dialog", caption: "Add mail account with provider auto-discovery" },
      { src: "/guide/settings-accounts.png", alt: "Settings Email Accounts list", caption: "Settings → Email Accounts with Edit button" },
    ],
  },
  {
    id: "signatures",
    title: "3. Configuring Signatures",
    steps: [
      "Inside the Edit account dialog, click Manage signatures.",
      "Create one or more rich-text signatures, set a default signature per account, or switch signatures while composing.",
    ],
    images: [
      { src: "/guide/signature-manager.png", alt: "Signature Manager dialog", caption: "Signature Manager with rich-text editor" },
    ],
  },
  {
    id: "inbox",
    title: "4. Unified Inbox, Split Tabs & Threading",
    steps: [
      "Use Split Inbox tabs (All, Primary, Newsletters, Notifications) in your Inbox to stay focused.",
      "Replies are grouped automatically into conversation threads with count badges and collapsible history.",
      "Use Select all for bulk Archive, Delete, Mark read/unread, Star, Labels, or Custom Folder moves, or right-click any message for quick actions.",
      "Use the Bell icon in the reading pane toolbar to set Follow-up reminders (In 2 days, In 5 days, In 1 week) or the Clock icon to Snooze.",
    ],
    images: [
      { src: "/guide/dashboard-inbox.png", alt: "Postbox Unified Inbox and Reading Pane", caption: "Unified Inbox with Split Tabs, Threading, and AI controls" },
    ],
  },
  {
    id: "compose",
    title: "5. Composing, Templates, Send Later & AI Assist",
    steps: [
      "Click Compose (C) to open the New message dialog.",
      "Pick your From account and Signature, format with the rich-text editor, and attach files or inline images.",
      "Use Templates to insert reusable {{first_name}} snippets, AI Assist to Improve tone / Shorten / Draft reply, or the Clock button next to Send to schedule delivery for later.",
    ],
    images: [
      { src: "/guide/compose-dialog.png", alt: "Postbox Compose dialog", caption: "New message composer with Templates, AI Assist, and Send later" },
    ],
  },
  {
    id: "command-palette",
    title: "6. Command Palette, Search & Shortcuts",
    steps: [
      "Press Ctrl+K (or Cmd+K on macOS) anywhere in the dashboard to jump between folders, labels, and accounts, open Inbox Rules, or run message actions.",
      "Press / to search using full-text search and filter chips (from:, to:, has:attachment, is:unread, before:, after:).",
      "Press ? anytime to open the Keyboard Shortcuts cheat sheet.",
    ],
    images: [
      { src: "/guide/command-palette.png", alt: "Postbox Command Palette", caption: "Command Palette (Ctrl/Cmd+K)" },
    ],
  },
  {
    id: "byok-ai",
    title: "7. AI Assistant (BYOK — Bring Your Own Key)",
    steps: [
      "Open Settings → AI (BYOK) (/settings?tab=ai).",
      "Choose Google Gemini, OpenAI, or Anthropic, paste your API key, and click Save AI key. Keys are encrypted at rest with AES-256-GCM.",
      "Use Summarize and Quick replies directly above any email thread, and AI Assist inside Compose.",
    ],
    images: [
      { src: "/guide/settings-ai.png", alt: "Settings AI BYOK tab", caption: "Settings → AI (BYOK)" },
    ],
  },
  {
    id: "plans",
    title: "8. Plans & Team Collaboration",
    steps: [
      "Start on the Free plan ($0 forever, up to 2 accounts), or request Pro ($4/month) or Team ($6/member/month) for unlimited accounts, shared drafts, internal comments, and assignments.",
    ],
    images: [
      { src: "/guide/pricing.png", alt: "Postbox Pricing plans", caption: "Free, Pro, and Team plans (/pricing)" },
    ],
  },
]

export default function GuidePage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back to Inbox
          </Link>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mail className="h-4 w-4" />
          </div>
          <span>Postbox User Guide</span>
        </div>
        <div className="w-24" />
      </header>

      <main className="mx-auto max-w-4xl space-y-12 px-6 py-10">
        <div className="space-y-3 border-b border-border pb-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Platform Walkthrough
          </div>
          <h1 className="text-3xl font-bold tracking-tight">How to Use Postbox</h1>
          <p className="text-sm text-muted-foreground">
            Step-by-step guide to connecting accounts, configuring signatures, organizing your inbox, automating rules, and using BYOK AI.
          </p>
        </div>

        {SECTIONS.map((section) => (
          <section key={section.id} id={section.id} className="space-y-4">
            <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              {section.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <div className="grid gap-4 pt-2 sm:grid-cols-1">
              {section.images.map((img) => (
                <figure key={img.src} className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  <img src={img.src} alt={img.alt} className="w-full object-cover" />
                  <figcaption className="border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
                    {img.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}
