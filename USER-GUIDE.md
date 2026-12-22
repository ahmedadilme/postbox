# Postbox User Guide — How to Use the Platform

Welcome to **Postbox**, a unified, privacy-first email workspace for individuals and teams. This guide walks you through every part of the platform using screenshots from the live application.

---

## 1. Signing In & Onboarding

1. Open your Postbox URL and click **Get Started Free** (`/sign-up`) or **Sign in** (`/sign-in`).
2. Enter your name, email, and password to create your workspace.

![Postbox Sign-in Screen](docs/images/sign-in.png)

3. When you first sign in with no email accounts connected, Postbox opens the **Welcome to Postbox** onboarding wizard to guide you through connecting your first inbox (or you can click **Skip for now**).

![Postbox Onboarding Wizard](docs/images/onboarding.png)

---

## 2. Connecting & Updating Email Accounts

### Add an Account
- Click **Add account** in the sidebar (or press `Ctrl/Cmd+K` → *Add mail account*).
- **Auto-Discovery**: Entering an email from Gmail, Outlook, iCloud, Fastmail, or Yahoo automatically fills in the IMAP and SMTP host, port, and TLS settings.
- **Test Connection**: Click **Test connection** before saving to verify incoming and outgoing credentials, then click **Add account**.

![Add Email Account Dialog](docs/images/add-account.png)

### Update Server Details, Passwords & Signatures
If your password, IMAP/SMTP host, port, or SSL/TLS settings change:
1. Go to **Settings → Email Accounts** (`/settings?tab=accounts`) or open the account menu in the sidebar.
2. Click **Edit** next to the account.

![Settings — Email Accounts](docs/images/settings-accounts.png)

3. Update **Display name**, **Email**, **Incoming Server**, or **Outgoing Server (SMTP)**. Leave password fields blank to keep your existing encrypted password, or enter a new one, then click **Test connection** and **Save**.

### Configure Signatures
1. Inside the **Edit** account dialog, click **Manage signatures**.
2. Create one or more rich-text signatures, set a **default** signature for that account, or edit/delete existing signatures. You can also switch signatures on the fly in the **Compose** dialog.

![Signature Manager Dialog](docs/images/signature-manager.png)

---

## 3. Reading, Threading & Organizing Your Inbox

The main dashboard gives you a unified three-pane workspace: **Sidebar** (accounts, folders, smart folders, labels), **Message List**, and **Reading Pane**.

![Postbox Unified Inbox & Reading Pane](docs/images/dashboard-inbox.png)

### Key Inbox Workflows
- **Split Inbox Tabs**: When viewing **Inbox**, switch between **All**, **Primary**, **Newsletters**, and **Notifications** at the top of the message list.
- **Conversation Threading**: Replies are automatically grouped into threads with a count badge (e.g., `2 messages`) and collapsible message cards.
- **Bulk Selection**: Click **Select all** (or individual checkboxes) to batch **Archive**, **Delete**, **Mark read/unread**, **Star**, **Apply labels**, or **Move to custom folder**.
- **Right-Click Context Menu**: Right-click any message row to **Reply**, **Reply all**, **Forward**, **Mark read/unread**, **Not spam** (when in Spam), **Move to folder**, or **Delete**.
- **Follow-up Reminders & Snooze**: Use the **Bell** icon in the reading pane toolbar (*In 2 days*, *In 5 days*, *In 1 week*) to resurface a thread if you need a follow-up, or use the **Clock** icon to snooze it.
- **Privacy Controls**: HTML emails render in a sandboxed `<iframe>` with a **Dark Reader** toggle, remote-image/tracker blocking, inline image/PDF previews, and a one-click **Unsubscribe** banner when `List-Unsubscribe` headers are present.

---

## 4. Composing, Templates, Send Later & AI Assist

Click **Compose** (`C`) in the sidebar to open the composer:

![Postbox Compose Dialog](docs/images/compose-dialog.png)

- **From & Signature**: Choose which connected account and signature to send from.
- **To / Cc / Bcc & Rich Text**: Format text, insert links, attach files, or paste inline images. Drafts auto-save your recipients, Bcc, attachments, and inline images.
- **Templates**: Click the **Templates** icon (document icon) in the bottom-left toolbar to save or insert reusable snippets with `{{first_name}}` and `{{email}}` variables.
- **AI Assist**: Click **AI Assist** in the bottom-left toolbar to **Improve tone**, **Shorten**, or **Draft reply** using your BYOK key.
- **Send Later**: Click the **Clock** icon next to **Send** to schedule delivery for *Tomorrow · 9:00 AM*, *Monday · 9:00 AM*, or a custom date and time.

---

## 5. Command Palette, Search & Shortcuts

### Command Palette (`Ctrl+K` / `Cmd+K`)
Press `Ctrl+K` (Windows/Linux) or `Cmd+K` (macOS) anywhere in the dashboard to jump to folders, labels, or accounts, open **Inbox Rules**, or run actions on the open message.

![Postbox Command Palette](docs/images/command-palette.png)

### Search & Filter Chips
Press `/` to focus search. Use the filter toggles (**Unread**, **Starred**, **Flagged**, **Has attachment**) or operators (`from:`, `to:`, `subject:`, `after:YYYY-MM-DD`, `before:YYYY-MM-DD`).

### Keyboard Shortcuts Cheat Sheet (`?`)
Press `?` anytime to view all shortcuts (`J`/`K` navigate, `E` archive, `#` delete, `S` star, `U` mark read/unread, `R` reply, `C` compose).

---

## 6. AI Assistant (BYOK — Bring Your Own Key)

Postbox lets you connect your own **Google Gemini**, **OpenAI**, or **Anthropic** API key so you pay your provider directly with zero markup:

1. Open **Settings → AI (BYOK)** (`/settings?tab=ai`).
2. Select your provider, paste your API key (and optional model override), and click **Save AI key**. Your key is encrypted at rest with AES-256-GCM.

![Settings — AI (BYOK)](docs/images/settings-ai.png)

3. In any email thread, click **Summarize** for a concise summary and bulleted key points, or **Quick replies** to generate clickable reply chips.

---

## 7. Plans & Team Collaboration

Start free with up to 2 email accounts, or request **Pro** (`$4/month`) or **Team** (`$6/member/month`) for unlimited accounts, shared drafts, internal comments, and message assignments.

![Postbox Pricing Plans](docs/images/pricing.png)
