"use client"

import Link from "next/link"
import {
  Mail,
  ChevronRight,
  Zap,
  Shield,
  Users,
  Layers,
  ArrowRight,
  Search,
  Sparkles,
  Clock,
  Command,
  EyeOff,
  Workflow,
  BellRing,
} from "lucide-react"

export function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      {/* Nav */}
      <header className="flex h-14 items-center justify-between border-b border-border px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mail className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-foreground">Postbox</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link href="/guide" className="text-sm text-muted-foreground hover:text-foreground">User guide</Link>
          <Link href="/pricing" className="text-sm text-muted-foreground hover:text-foreground">Pricing</Link>
          <Link href="/sign-in" className="text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
          <Link
            href="/sign-up"
            className="inline-flex h-8 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
          >
            Get Started Free
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-6 py-20 text-center md:py-28">
        <div className="mx-auto max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
            <Zap className="h-3 w-3 text-primary" />
            Unified Inbox · Command Palette · BYOK AI
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-6xl">
            All your email accounts.
            <br />
            <span className="text-primary">One fast, private workspace.</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground md:text-xl">
            Connect Gmail, Outlook, iCloud, Fastmail, or custom IMAP/SMTP servers once. Triage with conversation threading, Split Inbox tabs, schedule send, inbox rules, and your own AI key—without vendor lock-in.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/sign-up"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
            >
              Get started free <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="text-xs text-muted-foreground">No credit card required · Installable PWA</span>
          </div>
        </div>
      </section>

      {/* Provider Strip */}
      <section className="border-y border-border bg-muted/30 py-7">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-6 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Works with</span>
          <span>Gmail</span>
          <span>Outlook / M365</span>
          <span>iCloud</span>
          <span>Fastmail</span>
          <span>Yahoo</span>
          <span>Custom IMAP &amp; SMTP</span>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Built for high-speed inbox zero</h2>
          <p className="mt-3 text-muted-foreground">
            Everything you need to read, search, automate, and reply across all your accounts.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <FeatureCard
            icon={<Command className="h-5 w-5" />}
            title="Command Palette & Shortcuts"
            desc="Press Ctrl/Cmd+K to jump between folders, labels, and accounts or run actions instantly. Press ? anytime for the shortcut cheat sheet."
          />
          <FeatureCard
            icon={<Layers className="h-5 w-5" />}
            title="Threaded & Split Inbox"
            desc="Automatic conversation threading with collapsible history, plus Primary, Newsletters, and Notifications tabs to keep focus."
          />
          <FeatureCard
            icon={<Search className="h-5 w-5" />}
            title="Full-Text Search & Filter Chips"
            desc="PostgreSQL full-text indexing with one-click filter chips for from:, to:, has:attachment, is:unread, and date ranges."
          />
          <FeatureCard
            icon={<EyeOff className="h-5 w-5" />}
            title="Privacy-First Reader"
            desc="Sandboxed iframe rendering, toggleable Dark Reader, tracker & remote-image blocking, inline PDF/image previews, and one-click unsubscribe."
          />
          <FeatureCard
            icon={<Clock className="h-5 w-5" />}
            title="Send Later, Templates & Follow-ups"
            desc="Schedule emails for later, insert reusable {{first_name}} snippets, snooze threads, and set follow-up reminders if no one replies."
          />
          <FeatureCard
            icon={<Workflow className="h-5 w-5" />}
            title="Inbox Rules & Automations"
            desc="Create rules to auto-star, mark read, archive, or label incoming mail automatically during IMAP sync."
          />
          <FeatureCard
            icon={<Sparkles className="h-5 w-5" />}
            title="AI Assistant via BYOK"
            desc="Bring your own Gemini, OpenAI, or Anthropic key for thread summaries, quick replies, and compose assist. Keys are encrypted at rest."
          />
          <FeatureCard
            icon={<BellRing className="h-5 w-5" />}
            title="Real-Time Sync & Web Push"
            desc="Domain auto-discovery, IMAP IDLE background sync, and self-hosted VAPID Web Push notifications on desktop and mobile."
          />
          <FeatureCard
            icon={<Shield className="h-5 w-5" />}
            title="Encrypted Credentials & Teams"
            desc="Mail credentials and AI keys are AES-256-GCM encrypted at rest. Collaborate with shared drafts, comments, and assignments."
          />
        </div>
      </section>

      {/* Plans */}
      <section className="border-y border-border bg-muted/20 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Straightforward plans for growing teams</h2>
            <p className="mt-3 text-muted-foreground">Start free, then add the features your business needs.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Free</p>
              <p className="mt-2 text-3xl font-bold text-foreground">$0 <span className="text-sm font-normal text-muted-foreground">forever</span></p>
              <p className="mt-2 text-sm text-muted-foreground">2 email accounts, 5 custom folders, and 7-day message history.</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-medium text-muted-foreground">Pro</p>
              <p className="mt-2 text-3xl font-bold text-foreground">$4 <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
              <p className="mt-2 text-sm text-muted-foreground">1 member, unlimited accounts &amp; history, custom folders, labels, snooze, signatures, and BYOK AI.</p>
            </div>
            <div className="rounded-xl border border-primary bg-primary/5 p-5">
              <p className="text-sm font-medium text-muted-foreground">Team</p>
              <p className="mt-2 text-3xl font-bold text-foreground">$6 <span className="text-sm font-normal text-muted-foreground">/ member / month</span></p>
              <p className="mt-2 text-sm text-muted-foreground">Unlimited members &amp; accounts, shared drafts, internal comments, assignments, and activity history.</p>
            </div>
          </div>
          <div className="mt-7 text-center">
            <Link href="/pricing" className="text-sm font-medium text-primary hover:underline">See plans and upgrade</Link>
            <p className="mt-2 text-xs text-muted-foreground">Start free or upgrade anytime from Pricing with Swipe checkout or an upgrade request.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-primary/5 px-6 py-24 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground">
          Bring your connected inboxes together
        </h2>
        <p className="mt-3 text-muted-foreground">Create an account and connect your first email account in seconds.</p>
        <Link
          href="/sign-up"
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
        >
          Get started free <ChevronRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>Postbox</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link href="/guide" className="hover:text-foreground">User guide</Link>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
            <Link href="/sign-up" className="hover:text-foreground">Sign up</Link>
          </div>
          <p className="text-xs text-muted-foreground">&copy; {new Date().getFullYear()} Postbox. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="mb-1 text-base font-semibold text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
  )
}
