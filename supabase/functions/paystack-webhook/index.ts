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
/**
 * For things that aren't failures but must not be missed — a refund, a
 * chargeback. These need a human, and nobody reads Edge Function logs
 * unprompted.
 */
async function reportNotice(message: string, context?: Record<string, unknown>) {
  console.error(message, context ?? "")
  if (!SENTRY_DSN) return
  initSentryOnce()
  Sentry.captureMessage(message, {
    level: "warning",
    ...(context ? { extra: context } : {}),
  })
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

          // Any failure below throws deliberately: a 500 makes Paystack
          // retry, which is what we want if the user has paid but the
          // unlock didn't land. Silently swallowing it would take their
          // money and give them nothing.
          const reference = (data.reference ?? null) as string | null

          const { data: existing, error: lookupError } = await supabase
            .from("application_unlocks")
            .select("id, paystack_reference, revoked_at")
            .eq("user_id", userId)
            .eq("application_id", applicationId)
            .maybeSingle()

          if (lookupError) throw lookupError

          if (!existing) {
            // Paystack redelivers on any non-2xx response, so this has to be
            // safe to run repeatedly. The unique constraint on
            // (user_id, application_id) makes a concurrent redelivery a
            // no-op rather than a duplicate unlock.
            const { error: unlockError } = await supabase
              .from("application_unlocks")
              .upsert(
                {
                  user_id: userId,
                  application_id: applicationId,
                  paystack_reference: reference,
                  amount: data.amount ?? null,
                  currency: data.currency ?? null,
                },
                { onConflict: "user_id,application_id", ignoreDuplicates: true }
              )

            if (unlockError) throw unlockError
          } else if (existing.paystack_reference !== reference) {
            // A different reference for an application that already has a
            // row means a genuinely new payment, which only happens after
            // the first was revoked — re-paying is the only way back in once
            // a refund has withdrawn access. Reinstate it.
            //
            // Matching on the reference rather than blindly clearing
            // revoked_at is what keeps a redelivery of the *original*
            // charge from silently undoing a refund.
            const { error: reinstateError } = await supabase
              .from("application_unlocks")
              .update({
                paystack_reference: reference,
                amount: data.amount ?? null,
                currency: data.currency ?? null,
                revoked_at: null,
                revoked_reason: null,
              })
              .eq("id", existing.id)

            if (reinstateError) throw reinstateError
          }
          // Same reference, row already present — a redelivery. Nothing to do.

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

      case "refund.processed": {
        // Money has actually gone back. Withdraw the unlock it bought,
        // otherwise a customer can pay, unlock, refund, and keep the
        // product. This is also the event that settles a lost dispute —
        // Paystack refunds the charge when the bank rules against us — so
        // revocation lives here rather than in the dispute handler.
        const data = event.data
        const reference = (data.transaction_reference ??
          data.transaction?.reference ??
          data.reference) as string | undefined

        if (!reference) {
          await reportNotice("refund.processed with no transaction reference", {
            refund: data?.id,
          })
          break
        }

        const { data: unlock, error: lookupError } = await supabase
          .from("application_unlocks")
          .select("id, user_id, application_id, amount, revoked_at")
          .eq("paystack_reference", reference)
          .maybeSingle()

        if (lookupError) throw lookupError

        if (!unlock) {
          // Legacy subscription charges have no unlock row. Not an error.
          console.error(`refund.processed: no unlock for reference ${reference}`)
          break
        }

        // A partial refund is a goodwill gesture, not a reversal — revoking
        // access for it would punish a customer we just tried to help.
        const refunded = Number(data.amount ?? 0)
        const paid = Number(unlock.amount ?? 0)

        if (paid > 0 && refunded > 0 && refunded < paid) {
          await reportNotice(
            `Partial refund on ${reference} — access left intact, review manually`,
            { refunded, paid, userId: unlock.user_id }
          )
          break
        }

        if (unlock.revoked_at) break // Already revoked; redelivery.

        const { error: revokeError } = await supabase
          .from("application_unlocks")
          .update({
            revoked_at: new Date().toISOString(),
            revoked_reason: `refund.processed ref=${reference}`,
          })
          .eq("id", unlock.id)

        if (revokeError) throw revokeError

        await reportNotice(`Unlock revoked after refund on ${reference}`, {
          userId: unlock.user_id,
          applicationId: unlock.application_id,
        })
        break
      }

      case "charge.dispute.create": {
        // A chargeback has been opened. Deliberately NOT a revocation: a
        // dispute can still be won, and cutting access off from someone who
        // turns out to be in the right is worse than the few days of risk.
        // If it is lost, Paystack refunds the charge and the handler above
        // withdraws access then.
        const data = event.data
        const reference = (data.transaction?.reference ??
          data.transaction_reference) as string | undefined

        if (reference) {
          await supabase
            .from("application_unlocks")
            .update({ disputed_at: new Date().toISOString() })
            .eq("paystack_reference", reference)
        }

        await reportNotice(
          `Chargeback opened on ${reference ?? "unknown reference"} — respond before the deadline`,
          { amount: data?.amount, dueAt: data?.due_at, reference }
        )
        break
      }

      case "charge.dispute.resolve": {
        // Clear the flag either way. If we lost, refund.processed does the
        // revoking — this handler deliberately doesn't try to interpret
        // Paystack's resolution values to decide access.
        const data = event.data
        const reference = (data.transaction?.reference ??
          data.transaction_reference) as string | undefined

        if (reference) {
          await supabase
            .from("application_unlocks")
            .update({ disputed_at: null })
            .eq("paystack_reference", reference)
        }

        await reportNotice(
          `Chargeback resolved on ${reference ?? "unknown reference"}`,
          { resolution: data?.resolution, status: data?.status, reference }
        )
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
