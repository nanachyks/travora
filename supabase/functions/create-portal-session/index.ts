import { createClient } from "jsr:@supabase/supabase-js@2"
import Stripe from "npm:stripe@17"

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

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
    if (!STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY secret is not configured")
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
    const returnUrl = body?.returnUrl

    if (!returnUrl) {
      return new Response(JSON.stringify({ error: "returnUrl is required" }), {
        status: 400,
        headers: jsonHeaders,
      })
    }

    const { data: sub, error: subError } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle()

    if (subError) throw subError

    if (!sub?.stripe_customer_id) {
      return new Response(
        JSON.stringify({ error: "No billing account found for this user yet." }),
        { status: 400, headers: jsonHeaders }
      )
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" })

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: returnUrl,
    })

    return new Response(JSON.stringify({ url: portalSession.url }), { headers: jsonHeaders })
  } catch (error) {
    console.error("create-portal-session error:", error)
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to create portal session",
      }),
      { status: 500, headers: jsonHeaders }
    )
  }
})
