import { createClient } from "jsr:@supabase/supabase-js@2"

// Server-side only. Deleting an auth.users row requires the service role
// (admin) key, which must never be exposed to the browser.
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

    // Deleting the auth.users row cascades to profiles, applications,
    // visa_scores, documents, document_analyses, and usage_logs via the
    // "on delete cascade" foreign keys already defined on each table.
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)

    if (deleteError) throw deleteError

    return new Response(JSON.stringify({ success: true }), { headers: jsonHeaders })
  } catch (error) {
    console.error("delete-account error:", error)
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to delete account",
      }),
      { status: 500, headers: jsonHeaders }
    )
  }
})
