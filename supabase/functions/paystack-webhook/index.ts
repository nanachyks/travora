import { createClient } from "jsr:@supabase/supabase-js@2"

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
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Webhook error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
})
