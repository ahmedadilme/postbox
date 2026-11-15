"use client"

import { useEffect, useRef } from "react"
import type { MailMessage } from "@/lib/mail/types"

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i)
  return output
}

export function useDesktopNotifications(messages: MailMessage[], enabled = true) {
  const notifiedRef = useRef<Set<number>>(new Set())
  const pushSubscribedRef = useRef(false)

  useEffect(() => {
    if (!enabled || pushSubscribedRef.current) return
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return
    if (!("Notification" in window) || Notification.permission !== "granted") return

    pushSubscribedRef.current = true
    void (async () => {
      try {
        const keyRes = await fetch("/api/push/vapid-key")
        if (!keyRes.ok) return
        const { enabled: vapidEnabled, publicKey } = (await keyRes.json()) as { enabled?: boolean; publicKey?: string }
        if (!vapidEnabled || !publicKey) return
        const reg = await navigator.serviceWorker.ready
        let sub = await reg.pushManager.getSubscription()
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey),
          })
        }
        const json = sub.toJSON()
        if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
          await fetch("/api/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
          })
        }
      } catch {
        // Ignore Web Push registration failures in restricted environments
      }
    })()
  }, [enabled])

  useEffect(() => {
    if (!enabled || messages.length === 0) return

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      try {
        void Notification.requestPermission()
      } catch {
        // Notification permission request failed or is not supported
      }
    }

    const newUnread = messages.filter(
      (m) => !m.isRead && !notifiedRef.current.has(m.id),
    )

    for (const m of newUnread) {
      notifiedRef.current.add(m.id)

      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(m.fromName, {
            body: m.subject ? `${m.subject} — ${m.preview}` : m.preview,
            icon: "/icon-light-32x32.png",
            tag: `postbox-${m.id}`,
          })
        } catch {
          // Android Chrome throws TypeError: Illegal constructor for `new Notification()`.
          // Try displaying via the active service worker registration instead.
          if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
            void navigator.serviceWorker.ready.then((reg) => {
              void reg.showNotification(m.fromName, {
                body: m.subject ? `${m.subject} — ${m.preview}` : m.preview,
                icon: "/icon-192.png",
                tag: `postbox-${m.id}`,
              })
            }).catch(() => {})
          }
        }
      }
    }
  }, [messages, enabled])
}
