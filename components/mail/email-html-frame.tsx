"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Eye, Moon, ShieldAlert, Sun } from "lucide-react"

const TRACKER_URL_RE = /(?:\/open\b|\/wf\/open|\/track\/|mailtrack|sendgrid\.net\/wf\/open|pixel|beacon)/i

function processEmailHtml(rawHtml: string, allowRemoteImages: boolean) {
  if (typeof window === "undefined") {
    return { html: rawHtml, blockedImages: 0, strippedTrackers: 0 }
  }
  const doc = new DOMParser().parseFromString(rawHtml, "text/html")
  let blockedImages = 0
  let strippedTrackers = 0

  for (const img of Array.from(doc.querySelectorAll("img"))) {
    const src = (img.getAttribute("src") ?? "").trim()
    const widthAttr = Number(img.getAttribute("width") ?? "")
    const heightAttr = Number(img.getAttribute("height") ?? "")
    const style = (img.getAttribute("style") ?? "").toLowerCase()
    const isHidden =
      /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\s|;|$)/.test(style) ||
      (Number.isFinite(widthAttr) && widthAttr > 0 && widthAttr <= 3 && Number.isFinite(heightAttr) && heightAttr > 0 && heightAttr <= 3)
    const isTracker = isHidden || (Boolean(src) && TRACKER_URL_RE.test(src))

    if (isTracker) {
      img.remove()
      strippedTrackers += 1
      continue
    }

    if (!allowRemoteImages && /^https?:\/\//i.test(src)) {
      img.removeAttribute("src")
      img.setAttribute("data-blocked-src", src)
      img.setAttribute("alt", img.getAttribute("alt") || "Blocked remote image")
      img.style.border = "1px dashed #94a3b8"
      img.style.padding = "4px 8px"
      img.style.borderRadius = "4px"
      img.style.fontSize = "12px"
      img.style.color = "#64748b"
      blockedImages += 1
    }
  }

  if (!allowRemoteImages) {
    for (const el of Array.from(doc.querySelectorAll<HTMLElement>("[style]"))) {
      const style = el.getAttribute("style") ?? ""
      if (/url\(\s*['"]?https?:/i.test(style)) {
        el.setAttribute("style", style.replace(/url\(\s*['"]?https?:[^)]+\)/gi, "none"))
        blockedImages += 1
      }
    }
  }

  return {
    html: doc.body.innerHTML,
    blockedImages,
    strippedTrackers,
  }
}

export function EmailHtmlFrame({ html }: { html: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [allowRemoteImages, setAllowRemoteImages] = useState(false)
  const [darkReader, setDarkReader] = useState(false)
  const [height, setHeight] = useState(240)

  useEffect(() => {
    setAllowRemoteImages(false)
  }, [html])

  const processed = useMemo(
    () => processEmailHtml(html, allowRemoteImages),
    [html, allowRemoteImages],
  )

  const srcDoc = useMemo(() => {
    const themeCss = darkReader
      ? `
        html, body { background: #0f172a !important; color: #e2e8f0 !important; color-scheme: dark; }
        body * { background-color: transparent !important; color: inherit !important; border-color: #334155 !important; }
        a { color: #60a5fa !important; }
      `
      : `
        html, body { background: transparent; color: #0f172a; }
        a { color: #2563eb; }
      `
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<base target="_blank" rel="noopener noreferrer" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 15px;
    line-height: 1.65;
    overflow-wrap: anywhere;
  }
  img { max-width: 100%; height: auto; }
  table { max-width: 100%; }
  pre, code { white-space: pre-wrap; max-width: 100%; }
  blockquote { margin: 0.75em 0; padding-left: 0.75em; border-left: 3px solid #cbd5e1; color: #64748b; }
  ${themeCss}
</style>
</head>
<body>${processed.html}</body>
</html>`
  }, [processed.html, darkReader])

  function syncHeight() {
    const doc = iframeRef.current?.contentDocument
    if (!doc) return
    const next = Math.max(doc.documentElement?.scrollHeight ?? 0, doc.body?.scrollHeight ?? 0, 80)
    setHeight(next + 8)
  }

  useEffect(() => {
    const frame = iframeRef.current
    if (!frame) return
    let observer: ResizeObserver | null = null
    const attach = () => {
      syncHeight()
      const body = frame.contentDocument?.body
      if (body && typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => syncHeight())
        observer.observe(body)
      }
    }
    attach()
    return () => observer?.disconnect()
  }, [srcDoc])

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          {(processed.blockedImages > 0 || processed.strippedTrackers > 0) ? (
            <>
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
              <span>
                {processed.blockedImages > 0 && `${processed.blockedImages} remote image${processed.blockedImages > 1 ? "s" : ""} blocked`}
                {processed.blockedImages > 0 && processed.strippedTrackers > 0 && " · "}
                {processed.strippedTrackers > 0 && `${processed.strippedTrackers} tracker${processed.strippedTrackers > 1 ? "s" : ""} stripped`}
              </span>
              {processed.blockedImages > 0 && !allowRemoteImages && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-6 gap-1 px-2 text-[11px]"
                  onClick={() => setAllowRemoteImages(true)}
                >
                  <Eye className="h-3 w-3" />
                  Load images
                </Button>
              )}
            </>
          ) : (
            <span>Sandboxed view</span>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 gap-1 px-2 text-[11px]"
          onClick={() => setDarkReader((v) => !v)}
          title={darkReader ? "Switch email to light view" : "Switch email to dark reader"}
        >
          {darkReader ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
          <span>{darkReader ? "Light reader" : "Dark reader"}</span>
        </Button>
      </div>

      <iframe
        ref={iframeRef}
        title="Email content"
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        srcDoc={srcDoc}
        onLoad={syncHeight}
        style={{ height }}
        className="w-full rounded-md border-0 bg-transparent"
      />
    </div>
  )
}
