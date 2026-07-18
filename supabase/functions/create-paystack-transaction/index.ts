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

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY")
const PAYSTACK_PLAN_CODE = Deno.env.get("PAYSTACK_PLAN_CODE")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

// Paystack's /transaction/initialize requires `amount` even when a `plan`
// is supplied — the plan's own price silently overrides whatever is sent
// here, but a missing/zero amount gets rejected with "Invalid Amount Sent".
// In pesewas (smallest GHS unit): GHS 130.00 = 13000. Override via the
// PAYSTACK_PLAN_AMOUNT secret if the plan price ever changes.
const PAYSTACK_PLAN_AMOUNT = Number(Deno.env.get("PAYSTACK_PLAN_AMOUNT") ?? "13000")

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" }

  try {
    if (!PAYSTACK_SECRET_KEY || !PAYSTACK_PLAN_CODE) {
      throw new Error("PAYSTACK_SECRET_KEY or PAYSTACK_PLAN_CODE secret is not configured")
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

    if (userError || !user || !user.email) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: jsonHeaders,
      })
    }

    const body = await req.json().catch(() => ({}))
    const callbackUrl = body?.callbackUrl

    if (!callbackUrl) {
      return new Response(JSON.stringify({ error: "callbackUrl is required" }), {
        status: 400,
        headers: jsonHeaders,
      })
    }

    const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        amount: PAYSTACK_PLAN_AMOUNT,
        plan: PAYSTACK_PLAN_CODE,
        callback_url: callbackUrl,
        metadata: { supabase_user_id: user.id },
      }),
    })

    const paystackJson = await paystackResponse.json()

    if (!paystackResponse.ok || !paystackJson.status) {
      throw new Error(paystackJson.message || "Paystack failed to initialize the transaction")
    }

    // Record a placeholder row now so the user shows up in our system even
    // if they abandon checkout before the webhook fires.
    await supabase.from("subscriptions").upsert(
      {
        user_id: user.id,
        provider: "paystack",
        status: "pending",
      },
      { onConflict: "user_id" }
    )

    return new Response(
      JSON.stringify({ authorizationUrl: paystackJson.data.authorization_url }),
      { headers: jsonHeaders }
    )
  } catch (error) {
    console.error("create-paystack-transaction error:", error)
    await reportError(error, { function: "create-paystack-transaction" })
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to start Paystack checkout",
      }),
      { status: 500, headers: jsonHeaders }
    )
  }
})
