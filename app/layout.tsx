import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const appBaseUrl = process.env.BETTER_AUTH_URL || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl),
  title: {
    default: 'Postbox — Unified Mail Dashboard',
    template: '%s | Postbox',
  },
  description:
    'A unified, privacy-first mail dashboard for individuals and teams. Connect Gmail, Outlook, iCloud, Fastmail, or custom IMAP/SMTP accounts with threading, Split Inbox, Command Palette, and BYOK AI.',
  keywords: [
    'unified inbox',
    'IMAP email client',
    'SMTP webmail',
    'BYOK AI email',
    'team shared inbox',
    'privacy email reader',
    'Postbox',
  ],
  openGraph: {
    type: 'website',
    siteName: 'Postbox',
    title: 'Postbox — Unified Mail Dashboard',
    description:
      'Connect all your IMAP/SMTP and OAuth email accounts in one fast, private workspace with Split Inbox, Command Palette, and BYOK AI.',
    images: [{ url: '/guide/dashboard-inbox.png', alt: 'Postbox Unified Mail Dashboard' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Postbox — Unified Mail Dashboard',
    description:
      'Connect all your IMAP/SMTP and OAuth email accounts in one fast, private workspace.',
    images: ['/guide/dashboard-inbox.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' }],
    shortcut: ['/favicon-32x32.png'],
    apple: [{ url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' }],
  },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Postbox' },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: '#2563eb',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className="font-sans antialiased">
        {children}
        <Toaster richColors position="bottom-right" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
