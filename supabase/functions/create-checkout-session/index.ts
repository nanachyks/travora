// Retired: billing moved from Stripe to Paystack. This function is kept
// deployed (dashboard delete is currently unreliable) but disarmed — it
// does nothing but return 410 Gone for any request.
Deno.serve(() => {
  return new Response(
    JSON.stringify({ error: "This endpoint has been retired. Billing now runs through Paystack." }),
    { status: 410, headers: { "Content-Type": "application/json" } }
  )
})
