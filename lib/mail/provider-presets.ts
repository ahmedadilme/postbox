export interface MailProviderPreset {
  provider: string
  incomingHost: string
  incomingPort: number
  incomingSecure: boolean
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  hint?: string
}

const DOMAIN_PRESETS: Record<string, MailProviderPreset> = {
  "gmail.com": {
    provider: "Gmail",
    incomingHost: "imap.gmail.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.gmail.com",
    smtpPort: 465,
    smtpSecure: true,
    hint: "If 2-Step Verification is enabled, use a Google App Password instead of your account password.",
  },
  "googlemail.com": {
    provider: "Gmail",
    incomingHost: "imap.gmail.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.gmail.com",
    smtpPort: 465,
    smtpSecure: true,
    hint: "If 2-Step Verification is enabled, use a Google App Password instead of your account password.",
  },
  "outlook.com": {
    provider: "Outlook.com",
    incomingHost: "outlook.office365.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    smtpSecure: false,
    hint: "Ensure IMAP is enabled in Outlook.com settings. Port 587 uses STARTTLS.",
  },
  "hotmail.com": {
    provider: "Outlook.com",
    incomingHost: "outlook.office365.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    smtpSecure: false,
    hint: "Ensure IMAP is enabled in Outlook.com settings. Port 587 uses STARTTLS.",
  },
  "live.com": {
    provider: "Outlook.com",
    incomingHost: "outlook.office365.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    smtpSecure: false,
  },
  "msn.com": {
    provider: "Outlook.com",
    incomingHost: "outlook.office365.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    smtpSecure: false,
  },
  "icloud.com": {
    provider: "iCloud Mail",
    incomingHost: "imap.mail.me.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.mail.me.com",
    smtpPort: 587,
    smtpSecure: false,
    hint: "Generate an App-Specific Password at appleid.apple.com for IMAP/SMTP access.",
  },
  "me.com": {
    provider: "iCloud Mail",
    incomingHost: "imap.mail.me.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.mail.me.com",
    smtpPort: 587,
    smtpSecure: false,
    hint: "Generate an App-Specific Password at appleid.apple.com for IMAP/SMTP access.",
  },
  "mac.com": {
    provider: "iCloud Mail",
    incomingHost: "imap.mail.me.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.mail.me.com",
    smtpPort: 587,
    smtpSecure: false,
  },
  "fastmail.com": {
    provider: "Fastmail",
    incomingHost: "imap.fastmail.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.fastmail.com",
    smtpPort: 465,
    smtpSecure: true,
    hint: "Create an App Password in Fastmail Settings → Privacy & Security.",
  },
  "fastmail.fm": {
    provider: "Fastmail",
    incomingHost: "imap.fastmail.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.fastmail.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "yahoo.com": {
    provider: "Yahoo Mail",
    incomingHost: "imap.mail.yahoo.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.mail.yahoo.com",
    smtpPort: 465,
    smtpSecure: true,
    hint: "Generate an App Password in Yahoo Account Security settings.",
  },
  "ymail.com": {
    provider: "Yahoo Mail",
    incomingHost: "imap.mail.yahoo.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.mail.yahoo.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "zoho.com": {
    provider: "Zoho Mail",
    incomingHost: "imap.zoho.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.zoho.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "zohomail.com": {
    provider: "Zoho Mail",
    incomingHost: "imap.zoho.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.zoho.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "gmx.com": {
    provider: "GMX Mail",
    incomingHost: "imap.gmx.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "mail.gmx.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "gmx.net": {
    provider: "GMX Mail",
    incomingHost: "imap.gmx.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "mail.gmx.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "aol.com": {
    provider: "AOL Mail",
    incomingHost: "imap.aol.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.aol.com",
    smtpPort: 465,
    smtpSecure: true,
  },
  "yandex.com": {
    provider: "Yandex Mail",
    incomingHost: "imap.yandex.com",
    incomingPort: 993,
    incomingSecure: true,
    smtpHost: "smtp.yandex.com",
    smtpPort: 465,
    smtpSecure: true,
  },
}

export function detectProviderPreset(email: string): MailProviderPreset | null {
  const atIndex = email.lastIndexOf("@")
  if (atIndex < 0) return null
  const domain = email.slice(atIndex + 1).trim().toLowerCase()
  if (!domain) return null
  return DOMAIN_PRESETS[domain] ?? null
}
