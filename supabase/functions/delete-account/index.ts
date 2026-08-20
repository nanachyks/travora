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

// Server-side only. Deleting an auth.users row requires the service role
// (admin) key, which must never be exposed to the browser.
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

    // Storage objects are NOT covered by the database cascade below — the
    // "documents" bucket would otherwise keep every uploaded passport and
    // bank statement after the account was gone. Files live under a
    // "<user id>/" prefix (see src/lib/storage.ts), so we clear that
    // prefix first, while we still have the id.
    //
    // Listing is paginated: Supabase Storage caps `list` at 1000 entries per
    // call, and silently returning only the first page would leave a heavy
    // user's documents behind — exactly the case where it matters most.
    // Each pass deletes what it just listed, so the next pass starts from a
    // shrunken bucket — we drain the first page repeatedly rather than
    // advancing an offset. MAX_PASSES bounds it at 100k files so a storage
    // bug can never spin this function until it times out.
    const PAGE_SIZE = 1000
    const MAX_PASSES = 100
    let removedCount = 0

    for (let pass = 0; pass < MAX_PASSES; pass++) {
      const { data: page, error: listError } = await supabase.storage
        .from("documents")
        .list(user.id, { limit: PAGE_SIZE })

      if (listError) {
        // Don't block account deletion on a storage failure, but do surface
        // it — orphaned documents are a privacy issue worth seeing.
        console.error("delete-account: failed to list storage objects:", listError)
        await reportError(listError, { function: "delete-account", stage: "list", pass })
        break
      }

      if (!page || page.length === 0) break

      const paths = page.map((file) => `${user.id}/${file.name}`)

      const { error: removeError } = await supabase.storage
        .from("documents")
        .remove(paths)

      if (removeError) {
        console.error("delete-account: failed to remove storage objects:", removeError)
        await reportError(removeError, { function: "delete-account", stage: "remove", pass })
        break
      }

      removedCount += paths.length

      if (page.length < PAGE_SIZE) break
    }

    if (removedCount > 0) {
      console.log(`delete-account: removed ${removedCount} stored document(s)`)
    }

    // Deleting the auth.users row cascades to profiles, applications,
    // visa_scores, documents, document_analyses, and usage_logs via the
    // "on delete cascade" foreign keys already defined on each table.
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)

    if (deleteError) throw deleteError

    return new Response(JSON.stringify({ success: true }), { headers: jsonHeaders })
  } catch (error) {
    console.error("delete-account error:", error)
    await reportError(error, { function: "delete-account" })
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to delete account",
      }),
      { status: 500, headers: jsonHeaders }
    )
  }
})
