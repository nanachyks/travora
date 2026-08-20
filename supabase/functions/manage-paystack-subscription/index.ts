import { createClient } from "jsr:@supabase/supabase-js@2"
import * as Sentry from "https://deno.land/x/sentry/index.mjs"

// --- Sentry error monitoring: no-ops entirely if SENTRY_DSN isn't set as
// an Edge Function secret. Kept inline (rather than a shared import) since
// this deploy tool bundles each function from a flattened root and doesn't
// resolve cross-function relative imports. ---
const SENTRY_DSN = Deno.env.get("SENTRY_DSN")
let sentryInitialized = false
function initSentryOnce() {
  if (sentryInitialized || !SENTRY_DSN) return
  Sentry.init({ dsn: SENTRY_DSN, defaultIntegrations: false, tracesSampleRate: 0.1 })
  Sentry.setTag("region", Deno.env.get("SB_REGION"))
  sentryInitialized = true
}
async function reportError(error: unknown, context?: Record<string, unknown>) {
  if (!SENTRY_DSN) return
  initSentryOnce()
  Sentry.captureException(error, context ? { extra: context } : undefined)
  await Sentry.flush(2000)
}
// --- end Sentry ---

// Only the fields this function reads off Paystack’s subscription list.
// Everything is optional — it is a third-party payload.
type PaystackSubscription = {
  subscription_code?: string
  next_payment_date?: string | null
  customer?: { customer_code?: string }
  plan?: { plan_code?: string }
}

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

// Browsers only read responses from origins named here. This is hygiene,
// not a security boundary: every handler below still verifies the caller’s
// JWT, and a non-browser client can send whatever Origin it likes.
const ALLOWED_ORIGINS = [
  "https://travora-visa.com",
  "https://www.travora-visa.com",
  "http://localhost:5173",
]

// Vercel preview deploys get a generated subdomain per build, so they
// cannot be enumerated above. Parsed rather than matched as a string: a
// host like notvercel.app.attacker.com must not pass as a suffix.
function isVercelPreview(origin: string) {
  try {
    const url = new URL(origin)
    return url.protocol === "https:" && url.hostname.endsWith(".vercel.app")
  } catch {
    return false
  }
}

function corsHeadersFor(req: Request) {
  const origin = req.headers.get("Origin") ?? ""
  const allowed = ALLOWED_ORIGINS.includes(origin) || isVercelPreview(origin)
  return {
    // Echoing back the canonical origin (rather than "*") on a miss gives
    // the browser a mismatch it will reject.
    "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    // The response body varies by Origin, so shared caches must not reuse it.
    Vary: "Origin",
  }
}

Deno.serve(async (req: Request) => {
  const corsHeaders = corsHeadersFor(req)

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" }

  try {
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("PAYSTACK_SECRET_KEY secret is not configured")
    }

    const authHeader = req.headers.get("Authorization")
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: jsonHeaders,
      })
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)
    const jwt = authHeader.replace("Bearer ", "")
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(jwt)

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: jsonHeaders,
      })
    }

    const body = await req.json().catch(() => ({}))
    const action: "manage" | "cancel" = body?.action === "cancel" ? "cancel" : "manage"

    const { data: sub, error: subError } = await supabase
      .from("subscriptions")
      .select("paystack_subscription_code, paystack_customer_code")
      .eq("user_id", user.id)
      .maybeSingle()

    if (subError) throw subError

    let code = sub?.paystack_subscription_code as string | undefined

    // The webhook that normally backfills this can be delayed or, in
    // Paystack's test mode, sometimes never arrives at all. Self-heal by
    // looking the subscription up directly from Paystack when we have a
    // customer code but no subscription code yet.
    if (!code && sub?.paystack_customer_code) {
      const listResponse = await fetch("https://api.paystack.co/subscription?perPage=100", {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
      })
      const listJson = await listResponse.json()

      const match = listResponse.ok
        ? (listJson.data as PaystackSubscription[] | undefined)?.find(
            (item) => item.customer?.customer_code === sub.paystack_customer_code
          )
        : undefined

      if (match) {
        code = match.subscription_code

        await supabase
          .from("subscriptions")
          .update({
            paystack_subscription_code: match.subscription_code,
            paystack_plan_code: match.plan?.plan_code ?? null,
            current_period_end: match.next_payment_date
              ? new Date(match.next_payment_date).toISOString()
              : null,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
      }
    }

    if (!code) {
      return new Response(
        JSON.stringify({ error: "No active Paystack subscription found for this account." }),
        { status: 400, headers: jsonHeaders }
      )
    }

    if (action === "manage") {
      const linkResponse = await fetch(
        `https://api.paystack.co/subscription/${code}/manage/link`,
        {
          headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
        }
      )

      const linkJson = await linkResponse.json()

      if (!linkResponse.ok || !linkJson.status) {
        throw new Error(linkJson.message || "Paystack failed to generate a management link")
      }

      return new Response(JSON.stringify({ url: linkJson.data.link }), { headers: jsonHeaders })
    }

    // action === "cancel": fetch the subscription's email token, then disable it.
    const subResponse = await fetch(`https://api.paystack.co/subscription/${code}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
    })
    const subJson = await subResponse.json()

    if (!subResponse.ok || !subJson.status) {
      throw new Error(subJson.message || "Paystack failed to look up the subscription")
    }

    const disableResponse = await fetch("https://api.paystack.co/subscription/disable", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code, token: subJson.data.email_token }),
    })
    const disableJson = await disableResponse.json()

    if (!disableResponse.ok || !disableJson.status) {
      throw new Error(disableJson.message || "Paystack failed to cancel the subscription")
    }

    await supabase
      .from("subscriptions")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("user_id", user.id)

    return new Response(JSON.stringify({ success: true }), { headers: jsonHeaders })
  } catch (error) {
    console.error("manage-paystack-subscription error:", error)
    await reportError(error, { function: "manage-paystack-subscription" })
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to manage subscription",
      }),
      { status: 500, headers: jsonHeaders }
    )
  }
})
