import { supabase } from "@/lib/supabaseClient"

/**
 * supabase-js only gives a generic "non-2xx status code" message for Edge
 * Function errors by default. The actual error text lives in the response
 * body, reachable via error.context (the raw Response). This pulls it out
 * so the UI can show the real reason instead of a dead end.
 */
async function extractFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === "object" && "context" in error) {
    const context = (error as { context?: Response }).context
    if (context && typeof context.json === "function") {
      try {
        const body = await context.json()
        if (body?.error) return body.error as string
      } catch {
        // response wasn't JSON — fall through to generic message
      }
    }
  }

  return error instanceof Error ? error.message : fallback
}

export type SubscriptionStatus = {
  status: string
  isPro: boolean
  currentPeriodEnd: string | null
}

// "non-renewing" still means the user paid for the current period, it just
// won't auto-renew — treat that as Pro until it actually lapses.
const PRO_STATUSES = ["active", "non-renewing", "trialing"]

export async function getSubscriptionStatus(): Promise<SubscriptionStatus> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { status: "free", isPro: false, currentPeriodEnd: null }
  }

  const { data, error } = await supabase
    .from("subscriptions")
    .select("status, current_period_end")
    .eq("user_id", user.id)
    .maybeSingle()

  if (error) throw error

  if (!data) {
    return { status: "free", isPro: false, currentPeriodEnd: null }
  }

  return {
    status: data.status,
    isPro: PRO_STATUSES.includes(data.status),
    currentPeriodEnd: data.current_period_end,
  }
}

/** Redirects the browser to Paystack Checkout to start a Pro subscription. */
export async function startCheckout() {
  const { data, error } = await supabase.functions.invoke("create-paystack-transaction", {
    body: {
      callbackUrl: `${window.location.origin}/settings?checkout=success`,
    },
  })

  if (error) {
    throw new Error(await extractFunctionErrorMessage(error, "Failed to start checkout."))
  }
  if (!data?.authorizationUrl) throw new Error("No checkout URL returned.")

  window.location.href = data.authorizationUrl
}

/** Redirects the browser to Paystack's hosted page for updating card details. */
export async function openBillingPortal() {
  const { data, error } = await supabase.functions.invoke("manage-paystack-subscription", {
    body: { action: "manage" },
  })

  if (error) {
    throw new Error(await extractFunctionErrorMessage(error, "Failed to open billing portal."))
  }
  if (!data?.url) throw new Error("No billing management URL returned.")

  window.location.href = data.url
}

/** Cancels the current Pro subscription (takes effect at the end of the paid period). */
export async function cancelSubscription() {
  const { error } = await supabase.functions.invoke("manage-paystack-subscription", {
    body: { action: "cancel" },
  })

  if (error) {
    throw new Error(await extractFunctionErrorMessage(error, "Failed to cancel subscription."))
  }
}
