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
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

// One-time charge to unlock a single application, in pesewas (smallest GHS
// unit): GHS 45.00 = 4500. No Paystack `plan` is sent — passing one is what
// turned this into a recurring subscription.
//
// The old GHS 130/month plan asked people to pay every month for something
// they need once. Priced against a UK visitor visa (~GHS 2,400 in
// non-refundable fees), a single GHS 45 is a far easier decision.
const PAYSTACK_UNLOCK_AMOUNT = Number(Deno.env.get("PAYSTACK_UNLOCK_AMOUNT") ?? "4500")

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

    const body = await req.json().catch(() => ({}))

    // Price quote. Deliberately answered before the auth check: the price is
    // public information shown on the marketing page to signed-out visitors,
    // and it lets the UI display exactly what will be charged instead of a
    // hardcoded number that can silently drift from the secret.
    //
    // `mode` reports which Paystack key is configured, derived from its
    // prefix — never the key itself. This matters because Paystack's
    // dashboard toggle does NOT control API behaviour: the key does. Without
    // this, a live key looks identical to a test key from the outside, and
    // "test" payments quietly charge real money.
    if (body?.action === "quote") {
      return new Response(
        JSON.stringify({
          amount: PAYSTACK_UNLOCK_AMOUNT,
          amountMajor: PAYSTACK_UNLOCK_AMOUNT / 100,
          currency: "GHS",
          mode: PAYSTACK_SECRET_KEY.startsWith("sk_test_") ? "test" : "live",
        }),
        { headers: jsonHeaders }
      )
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

    // --- Verify a completed payment by reference ---
    //
    // The webhook is the primary path from payment to unlock, but it is a
    // single delivery from a third party: a misconfigured URL, downtime, or
    // a dropped request means a customer pays and gets nothing, and we only
    // find out when they complain. This is the second path — Paystack
    // returns the reference on the callback redirect, and we confirm the
    // charge directly. Either path succeeding is enough; the unique
    // constraint makes both running harmless.
    if (body?.action === "verify") {
      const reference = body?.reference

      if (!reference || typeof reference !== "string") {
        return new Response(JSON.stringify({ error: "reference is required" }), {
          status: 400,
          headers: jsonHeaders,
        })
      }

      const verifyResponse = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` } }
      )

      const verifyJson = await verifyResponse.json()

      if (!verifyResponse.ok || !verifyJson.status) {
        return new Response(
          JSON.stringify({ status: "unknown", unlocked: false }),
          { status: 200, headers: jsonHeaders }
        )
      }

      const data = verifyJson.data ?? {}
      const meta = data.metadata ?? {}

      // The reference is guessable, so ownership is checked against the
      // metadata we set at initialization — never trust the caller to tell
      // us whose payment this is. Without this, anyone could unlock their
      // own application using someone else's reference.
      if (
        meta.purpose !== "application_unlock" ||
        meta.supabase_user_id !== user.id ||
        !meta.application_id
      ) {
        return new Response(
          JSON.stringify({ status: "not_found", unlocked: false }),
          { status: 200, headers: jsonHeaders }
        )
      }

      // Mobile money in Ghana settles asynchronously: the payer approves on
      // their phone, which can land after the browser has already returned.
      // "pending" is a normal intermediate state, not a failure — the client
      // polls, and the webhook usually resolves it first.
      if (data.status !== "success") {
        return new Response(
          JSON.stringify({
            status: data.status === "abandoned" ? "abandoned" : "pending",
            unlocked: false,
          }),
          { status: 200, headers: jsonHeaders }
        )
      }

      // Don't honour an underpayment.
      if (Number(data.amount) < PAYSTACK_UNLOCK_AMOUNT) {
        console.error(
          `verify: amount ${data.amount} below expected ${PAYSTACK_UNLOCK_AMOUNT} for ${reference}`
        )
        return new Response(
          JSON.stringify({ status: "underpaid", unlocked: false }),
          { status: 200, headers: jsonHeaders }
        )
      }

      // Mirrors the charge.success branch of paystack-webhook — the two run
      // as a race (whichever of the webhook and the browser return lands
      // first) and must agree. Duplicated rather than shared because the
      // deploy tool bundles each function from a flattened root and doesn't
      // resolve cross-function imports.
      const paidReference = (data.reference ?? reference) as string

      const { data: existing, error: lookupError } = await supabase
        .from("application_unlocks")
        .select("id, paystack_reference, revoked_at")
        .eq("user_id", user.id)
        .eq("application_id", meta.application_id)
        .maybeSingle()

      if (lookupError) throw lookupError

      if (!existing) {
        const { error: unlockError } = await supabase
          .from("application_unlocks")
          .upsert(
            {
              user_id: user.id,
              application_id: meta.application_id,
              paystack_reference: paidReference,
              amount: data.amount ?? null,
              currency: data.currency ?? null,
            },
            { onConflict: "user_id,application_id", ignoreDuplicates: true }
          )

        if (unlockError) throw unlockError
      } else if (existing.paystack_reference !== paidReference) {
        // A new payment for an application that already has a row — only
        // reachable after a refund revoked the previous one. Reinstate.
        const { error: reinstateError } = await supabase
          .from("application_unlocks")
          .update({
            paystack_reference: paidReference,
            amount: data.amount ?? null,
            currency: data.currency ?? null,
            revoked_at: null,
            revoked_reason: null,
          })
          .eq("id", existing.id)

        if (reinstateError) throw reinstateError
      }

      return new Response(
        JSON.stringify({
          status: "success",
          unlocked: true,
          applicationId: meta.application_id,
        }),
        { headers: jsonHeaders }
      )
    }

    const callbackUrl = body?.callbackUrl
    const applicationId = body?.applicationId

    if (!callbackUrl) {
      return new Response(JSON.stringify({ error: "callbackUrl is required" }), {
        status: 400,
        headers: jsonHeaders,
      })
    }

    if (!applicationId || typeof applicationId !== "string") {
      return new Response(JSON.stringify({ error: "applicationId is required" }), {
        status: 400,
        headers: jsonHeaders,
      })
    }

    // Confirm the application exists and belongs to this user before taking
    // any money — otherwise someone could pay to unlock a row that isn't
    // theirs, or one that no longer exists.
    const { data: application, error: applicationError } = await supabase
      .from("applications")
      .select("id, user_id, destination_country")
      .eq("id", applicationId)
      .maybeSingle()

    if (applicationError) throw applicationError

    if (!application || application.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Application not found." }), {
        status: 404,
        headers: jsonHeaders,
      })
    }

    // Don't charge twice for the same application. A revoked unlock does
    // not count — once a refund has withdrawn access, paying again is the
    // only way back in, so this must not block it.
    const { data: existingUnlock } = await supabase
      .from("application_unlocks")
      .select("id")
      .eq("user_id", user.id)
      .eq("application_id", applicationId)
      .is("revoked_at", null)
      .maybeSingle()

    if (existingUnlock) {
      return new Response(
        JSON.stringify({ error: "This application is already unlocked." }),
        { status: 409, headers: jsonHeaders }
      )
    }

    const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        amount: PAYSTACK_UNLOCK_AMOUNT,
        currency: "GHS",
        callback_url: callbackUrl,
        // `purpose` is what the webhook switches on: a charge without it is
        // a legacy subscription payment and is handled the old way.
        metadata: {
          supabase_user_id: user.id,
          application_id: applicationId,
          purpose: "application_unlock",
        },
      }),
    })

    const paystackJson = await paystackResponse.json()

    if (!paystackResponse.ok || !paystackJson.status) {
      throw new Error(paystackJson.message || "Paystack failed to initialize the transaction")
    }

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
