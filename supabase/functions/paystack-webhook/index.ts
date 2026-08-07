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

// Called by Paystack, not our frontend — verify_jwt is false and we verify
// the request ourselves via the x-paystack-signature header instead.
const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

async function verifySignature(rawBody: string, signature: string, secret: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  )
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody))
  const hex = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")

  return hex === signature
}

Deno.serve(async (req: Request) => {
  try {
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("PAYSTACK_SECRET_KEY secret is not configured")
    }

    const signature = req.headers.get("x-paystack-signature")
    if (!signature) {
      return new Response("Missing x-paystack-signature header", { status: 400 })
    }

    const rawBody = await req.text()
    const valid = await verifySignature(rawBody, signature, PAYSTACK_SECRET_KEY)

    if (!valid) {
      console.error("Paystack webhook signature verification failed")
      return new Response("Invalid signature", { status: 400 })
    }

    const event = JSON.parse(rawBody)
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)

    switch (event.event) {
      case "charge.success": {
        const data = event.data
        const userId = data.metadata?.supabase_user_id as string | undefined
        const customerCode = data.customer?.customer_code as string | undefined
        const purpose = data.metadata?.purpose as string | undefined
        const applicationId = data.metadata?.application_id as string | undefined

        // One-time application unlock — the current paid model.
        if (purpose === "application_unlock") {
          if (!userId || !applicationId) {
            console.error(
              "application_unlock charge missing user_id or application_id metadata; skipping"
            )
            break
          }

          // Paystack redelivers on any non-2xx response, so this has to be
          // safe to run repeatedly. Both unique constraints on the table
          // (paystack_reference, and user+application) make a redelivery a
          // no-op rather than a duplicate unlock.
          const { error: unlockError } = await supabase
            .from("application_unlocks")
            .upsert(
              {
                user_id: userId,
                application_id: applicationId,
                paystack_reference: data.reference ?? null,
                amount: data.amount ?? null,
                currency: data.currency ?? null,
              },
              { onConflict: "user_id,application_id", ignoreDuplicates: true }
            )

          if (unlockError) {
            // Throwing here is deliberate: a 500 makes Paystack retry, which
            // is what we want if the user has paid but the unlock didn't
            // land. Silently swallowing it would take their money and give
            // them nothing.
            throw unlockError
          }

          break
        }

        // --- Legacy subscription handling below ---
        // Kept so anyone who subscribed under the old GHS 130/month plan
        // keeps working until their period lapses. New checkouts never
        // reach this branch.
        if (userId) {
          // First payment from our own Checkout redirect — we know the user directly.
          await supabase.from("subscriptions").upsert(
            {
              user_id: userId,
              provider: "paystack",
              paystack_customer_code: customerCode ?? null,
              paystack_plan_code: data.plan?.plan_code ?? null,
              paystack_authorization_code: data.authorization?.authorization_code ?? null,
              status: "active",
              amount: data.amount ?? null,
              currency: data.currency ?? null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          )
        } else if (customerCode) {
          // A renewal charge triggered by Paystack itself has no metadata —
          // find the user we already linked to this customer code.
          await supabase
            .from("subscriptions")
            .update({ status: "active", updated_at: new Date().toISOString() })
            .eq("paystack_customer_code", customerCode)
        } else {
          console.error("charge.success with no user_id metadata or customer_code; skipping")
        }
        break
      }

      case "subscription.create": {
        const data = event.data
        const userId = data.metadata?.supabase_user_id as string | undefined
        const customerCode = data.customer?.customer_code as string | undefined

        const patch = {
          paystack_subscription_code: data.subscription_code,
          paystack_plan_code: data.plan?.plan_code ?? null,
          status: "active",
          current_period_end: data.next_payment_date
            ? new Date(data.next_payment_date).toISOString()
            : null,
          updated_at: new Date().toISOString(),
        }

        if (userId) {
          // Match on user_id (from metadata) rather than only customer_code —
          // charge.success and subscription.create can arrive in either order,
          // and customer_code may not be written yet if this fires first.
          await supabase.from("subscriptions").upsert(
            {
              user_id: userId,
              provider: "paystack",
              paystack_customer_code: customerCode ?? null,
              ...patch,
            },
            { onConflict: "user_id" }
          )
        } else if (customerCode) {
          const { data: updated } = await supabase
            .from("subscriptions")
            .update(patch)
            .eq("paystack_customer_code", customerCode)
            .select()

          if (!updated || updated.length === 0) {
            console.error(
              "subscription.create matched no row by customer_code and had no metadata; skipping",
              customerCode
            )
          }
        }
        break
      }

      case "invoice.payment_failed": {
        // A renewal charge failed. Paystack will keep retrying on its own
        // schedule and eventually send subscription.disable if it gives up
        // — until then, mark this "past_due" so Pro access is suspended
        // (excluded from the isPro status list) without treating it as a
        // full cancellation, since the retry may still succeed.
        const data = event.data
        const subscriptionCode = (data.subscription?.subscription_code ??
          data.subscription_code) as string | undefined
        const customerCode = (data.subscription?.customer?.customer_code ??
          data.customer?.customer_code) as string | undefined

        if (subscriptionCode) {
          await supabase
            .from("subscriptions")
            .update({ status: "past_due", updated_at: new Date().toISOString() })
            .eq("paystack_subscription_code", subscriptionCode)
        } else if (customerCode) {
          await supabase
            .from("subscriptions")
            .update({ status: "past_due", updated_at: new Date().toISOString() })
            .eq("paystack_customer_code", customerCode)
        } else {
          console.error("invoice.payment_failed with no identifiable subscription/customer")
        }
        break
      }

      case "subscription.not_renew":
      case "subscription.disable": {
        const data = event.data
        const subscriptionCode = data.subscription_code as string | undefined
        const customerCode = data.customer?.customer_code as string | undefined

        if (subscriptionCode) {
          await supabase
            .from("subscriptions")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("paystack_subscription_code", subscriptionCode)
        } else if (customerCode) {
          await supabase
            .from("subscriptions")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("paystack_customer_code", customerCode)
        }
        break
      }

      default:
        // Ignore events we don't act on.
        break
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("paystack-webhook error:", error)
    await reportError(error, { function: "paystack-webhook" })
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Webhook error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
})
