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

/**
 * Fallback price of a single application unlock, in cedis.
 *
 * The authoritative value is the PAYSTACK_UNLOCK_AMOUNT edge-function
 * secret — the browser can't read secrets, so this is only used for the
 * first paint and if the quote call fails. Use `getUnlockPrice()` wherever
 * the number is shown next to a pay button, so nobody is ever quoted a
 * price different from what Paystack actually charges.
 */
export const UNLOCK_PRICE_GHS = 45

export type UnlockQuote = {
  price: number
  /**
   * Which Paystack key the server holds. "test" means charges are
   * simulated; "live" means real money moves. Paystack's own dashboard
   * toggle does not affect this — only the configured key does — so this
   * is the one reliable signal, and the UI surfaces it before anyone pays.
   */
  mode: "test" | "live"
}

/** Asks the edge function what an unlock costs and which key is in use. */
export async function getUnlockQuote(): Promise<UnlockQuote> {
  try {
    const { data, error } = await supabase.functions.invoke("create-paystack-transaction", {
      body: { action: "quote" },
    })

    if (error) throw error

    const major = Number(data?.amountMajor)

    return {
      price: Number.isFinite(major) && major > 0 ? major : UNLOCK_PRICE_GHS,
      // Anything other than an explicit "test" is treated as live. Failing
      // toward "real money" means we never hide a live charge behind a
      // reassuring test badge.
      mode: data?.mode === "test" ? "test" : "live",
    }
  } catch (err) {
    console.error("Failed to fetch unlock quote, using fallback:", err)
    return { price: UNLOCK_PRICE_GHS, mode: "live" }
  }
}

/** Convenience wrapper for surfaces that only display the price. */
export async function getUnlockPrice(): Promise<number> {
  return (await getUnlockQuote()).price
}

export type VerifyResult = {
  status:
    | "success"
    | "pending"
    | "abandoned"
    | "underpaid"
    | "not_found"
    | "unknown"
  unlocked: boolean
  applicationId?: string
}

/**
 * Confirms a payment directly with Paystack using the reference it returns
 * on the callback redirect, and creates the unlock if the charge landed.
 *
 * This is a second, independent path to the same outcome as the webhook.
 * Relying on one webhook delivery means any delivery failure leaves a
 * paying customer with nothing; with both, either one is enough.
 *
 * "pending" is expected for mobile money, which settles after the payer
 * approves on their phone — often after the browser has already returned.
 */
export async function verifyPayment(reference: string): Promise<VerifyResult> {
  const { data, error } = await supabase.functions.invoke("create-paystack-transaction", {
    body: { action: "verify", reference },
  })

  if (error) {
    throw new Error(await extractFunctionErrorMessage(error, "Couldn't verify the payment."))
  }

  return {
    status: data?.status ?? "unknown",
    unlocked: !!data?.unlocked,
    applicationId: data?.applicationId,
  }
}

/** Free AI document analyses included per account, over its lifetime.
 *  Mirrors FREE_ANALYSIS_ALLOWANCE in the analyze-document function. */
export const FREE_ANALYSIS_ALLOWANCE = 10

export type FreeUsage = {
  used: number
  allowance: number
  remaining: number
}

/**
 * How much of the free analysis allowance is left.
 *
 * Only analyses that actually consumed allowance are logged as
 * "ai_analysis" — ones covered by an unlock use "ai_analysis_unlocked" — so
 * this counts the right rows without needing a date window.
 */
export async function getFreeUsage(): Promise<FreeUsage> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { used: 0, allowance: FREE_ANALYSIS_ALLOWANCE, remaining: FREE_ANALYSIS_ALLOWANCE }
  }

  const { count, error } = await supabase
    .from("usage_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("action", "ai_analysis")

  if (error) throw error

  const used = count ?? 0

  return {
    used,
    allowance: FREE_ANALYSIS_ALLOWANCE,
    remaining: Math.max(0, FREE_ANALYSIS_ALLOWANCE - used),
  }
}

/**
 * Every application this user has already unlocked, as a Set for O(1)
 * lookups. One round trip instead of one per application — the Settings
 * list would otherwise fan out a query per row.
 */
export async function listUnlockedApplicationIds(): Promise<Set<string>> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return new Set()

  const { data, error } = await supabase
    .from("application_unlocks")
    .select("application_id")
    .eq("user_id", user.id)
    // A refunded unlock keeps its row for the payment history but no longer
    // grants access. This filter is the access check — leaving it off would
    // hand back everything a refund withdrew.
    .is("revoked_at", null)

  if (error) throw error

  return new Set((data ?? []).map((row) => row.application_id as string))
}

/** True when this specific application has been unlocked by a payment. */
export async function isApplicationUnlocked(applicationId: string): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return false

  const { data, error } = await supabase
    .from("application_unlocks")
    .select("id")
    .eq("user_id", user.id)
    .eq("application_id", applicationId)
    .is("revoked_at", null)
    .maybeSingle()

  if (error) throw error

  return !!data
}

/**
 * Redirects to Paystack Checkout to unlock one application with a single
 * payment. Not a subscription — a visa application is a one-off event, so
 * charging monthly for it never made sense.
 */
export async function startCheckout(applicationId: string) {
  if (!applicationId) {
    throw new Error("An application is required before unlocking.")
  }

  const { data, error } = await supabase.functions.invoke("create-paystack-transaction", {
    body: {
      applicationId,
      callbackUrl: `${window.location.origin}/application/${applicationId}?unlocked=1`,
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
