"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { requestPlanUpgrade } from "@/app/actions/upgrade-requests"
import { createSwipeUpgradeCheckout, syncSwipeCheckoutStatus } from "@/app/actions/swipe"
import { Button } from "@/components/ui/button"
import { ExternalLink, Loader2, RefreshCw } from "lucide-react"

export function PlanRequestButton({
  planId,
  signedIn,
  swipeEnabled = false,
  currentPlan,
  className,
  onRequested,
}: {
  planId: string
  signedIn: boolean
  swipeEnabled?: boolean
  currentPlan?: string
  className?: string
  onRequested?: (requestedPlan: string) => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [requested, setRequested] = useState(false)
  const [checkout, setCheckout] = useState<{
    checkoutId: number
    paymentUrl: string
    reference: string | null
    amount: string
    currency: string
  } | null>(null)
  const [checking, setChecking] = useState(false)

  if (!signedIn) {
    return (
      <Link
        href="/sign-up?redirectTo=%2Fpricing"
        className={className ?? "inline-flex h-10 w-full items-center justify-center rounded-md border border-border text-sm font-medium text-foreground hover:bg-accent"}
      >
        {swipeEnabled ? "Create account to upgrade" : "Create an account to request"}
      </Link>
    )
  }

  if (currentPlan === planId) {
    return (
      <Button type="button" variant="outline" disabled className={className ?? "w-full"}>
        Current plan
      </Button>
    )
  }

  async function handleSwipeCheckout() {
    setLoading(true)
    try {
      const res = await createSwipeUpgradeCheckout(planId)
      setCheckout({
        checkoutId: res.checkoutId,
        paymentUrl: res.paymentUrl,
        reference: res.reference,
        amount: res.amount,
        currency: res.currency,
      })
      window.open(res.paymentUrl, "_blank", "noopener,noreferrer")
      toast.success("Swipe checkout opened. Complete payment, then click Check payment status.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start Swipe checkout")
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyCheckout() {
    if (!checkout) return
    setChecking(true)
    try {
      const res = await syncSwipeCheckoutStatus(checkout.checkoutId)
      if (res.status === "COMPLETED") {
        toast.success(`Upgraded to ${res.planId.toUpperCase()}!`)
        setCheckout(null)
        router.refresh()
      } else {
        toast.info(`Payment status: ${res.status}`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not verify payment status")
    } finally {
      setChecking(false)
    }
  }

  async function handleRequest() {
    setLoading(true)
    try {
      const result = await requestPlanUpgrade(planId)
      setRequested(true)
      onRequested?.(result.requestedPlan)
      toast.success(result.created ? "Upgrade request sent to the Postbox admin" : `Your ${result.requestedPlan} request is already pending`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send upgrade request")
    } finally {
      setLoading(false)
    }
  }

  if (swipeEnabled) {
    return (
      <div className="space-y-2">
        <Button type="button" onClick={handleSwipeCheckout} disabled={loading} className={className ?? "w-full"}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Upgrade with Swipe
        </Button>

        {checkout && (
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
            <p className="font-medium text-foreground">
              Pending: {checkout.amount} {checkout.currency}
              {checkout.reference ? ` · Ref ${checkout.reference}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={checkout.paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                Open Swipe <ExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={handleVerifyCheckout}
                disabled={checking}
                className="inline-flex items-center gap-1 font-medium text-foreground hover:underline disabled:opacity-50"
              >
                {checking ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                Check payment status
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <Button type="button" onClick={handleRequest} disabled={loading || requested} className={className ?? "w-full"}>
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {requested ? "Request sent" : "Request this plan"}
    </Button>
  )
}
