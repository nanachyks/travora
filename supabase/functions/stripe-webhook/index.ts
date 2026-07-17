import { createClient } from "jsr:@supabase/supabase-js@2"
import Stripe from "npm:stripe@17"

// This function is called by Stripe, not by our own frontend, so it is
// deployed with verify_jwt = false and instead verifies the request using
// Stripe's own signature header. Never skip that verification step below.
const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY")
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

Deno.serve(async (req: Request) => {
  try {
    if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
      throw new Error("STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET secret is not configured")
    }

    const signature = req.headers.get("Stripe-Signature")
    if (!signature) {
      return new Response("Missing Stripe-Signature header", { status: 400 })
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" })
    const body = await req.text()

    let event: Stripe.Event
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, STRIPE_WEBHOOK_SECRET)
    } catch (err) {
      console.error("Webhook signature verification failed:", err)
      return new Response("Invalid signature", { status: 400 })
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)

    async function upsertFromSubscription(
      subscription: Stripe.Subscription,
      fallbackUserId?: string
    ) {
      const userId = (subscription.metadata?.supabase_user_id as string | undefined) ?? fallbackUserId

      if (!userId) {
        console.error("No supabase_user_id on subscription metadata; skipping", subscription.id)
        return
      }

      const { error } = await supabase.from("subscriptions").upsert(
        {
          user_id: userId,
          stripe_customer_id: subscription.customer as string,
          stripe_subscription_id: subscription.id,
          status: subscription.status,
          price_id: subscription.items.data[0]?.price?.id ?? null,
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      )

      if (error) console.error("Failed to upsert subscription:", error)
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session

        if (session.mode === "subscription" && session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          )
          await upsertFromSubscription(subscription, session.client_reference_id ?? undefined)
        }
        break
      }

      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const subscription = event.data.object as Stripe.Subscription
        await upsertFromSubscription(subscription)
        break
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription
        const userId = subscription.metadata?.supabase_user_id as string | undefined

        if (userId) {
          await supabase
            .from("subscriptions")
            .update({ status: "canceled", updated_at: new Date().toISOString() })
            .eq("user_id", userId)
        } else {
          await supabase
            .from("subscriptions")
            .update({ status: "canceled", updated_at: new Date().toISOString() })
            .eq("stripe_customer_id", subscription.customer as string)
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
    console.error("stripe-webhook error:", error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Webhook error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
})
