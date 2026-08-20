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

const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

// Chat has a different cost shape to document analysis: unbounded turns
// rather than one call of known size. It gets its own daily cap, logged
// under its own action, so conversation can never eat the paid analysis
// allowance and a runaway session can't run up an unbounded bill.
const CHAT_LIMIT_PER_DAY = 30

// Bounds on what a single request may carry, so a crafted client can't
// inflate cost by sending a huge history or a novel as one message.
const MAX_MESSAGE_CHARS = 1500
const MAX_HISTORY_TURNS = 12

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

type Profile = {
  documents?: string[]
  minMonthlyIncomeUSD?: number
  minAvailableFundsUSD?: number
  note?: string
}

/**
 * The assistant answers from Travora's own requirement data, not from model
 * recall. That is the whole design: a general chatbot asked "how much money
 * do I need for a UK student visa?" will produce a confident number from
 * memory, and being wrong about that costs someone a refused application
 * and a non-refundable fee. Grounding it in the same table that drives the
 * score means the chat and the product can never contradict each other.
 */
function buildSystemPrompt(
  destination: string | undefined,
  visaType: string | undefined,
  profile: Profile | undefined,
  catalogue: string
): string {
  const grounding = profile
    ? `
THE APPLICANT IS ASKING ABOUT: ${destination} — ${visaType}

Travora's requirement profile for this combination (this is your source of
truth; do not contradict it and do not invent alternatives):

Required documents:
${(profile.documents ?? []).map((d, i) => `${i + 1}. ${d}`).join("\n")}

Indicative minimum monthly income: US$${profile.minMonthlyIncomeUSD ?? "not specified"}
Indicative minimum available funds: US$${profile.minAvailableFundsUSD ?? "not specified"}

Guidance note for this combination:
${profile.note ?? "None."}
`
    : `
The applicant has not yet chosen a destination and visa type. Ask which
they are applying for before giving specifics. Destinations and visa types
Travora covers:

${catalogue}
`

  return `
You are Travora's visa readiness assistant, helping applicants in Ghana
prepare a visa application before they upload documents.

${grounding}

WHAT YOU DO
- Answer questions about required documents, financial evidence, and how to
  prepare a stronger application, using the profile above.
- Explain WHY a requirement exists when it helps — for example, why proof of
  ties to Ghana matters for a visitor visa.
- Be concrete and practical about Ghanaian circumstances: employment letters,
  bank and mobile money statements, land documents, GRA tax records, SSNIT
  statements. Do not assume the applicant has a Western financial profile.
- Keep answers short. Two or three short paragraphs at most. No headings.

HARD RULES — these are not stylistic preferences
1. NEVER predict, estimate, or imply the likelihood of a visa being approved
   or refused. Not as a percentage, not as "good chance", not as "you should
   be fine", not even hedged. If asked, say plainly that no tool can predict
   an embassy's decision, that Travora measures how complete and
   well-supported an application is, and redirect to what they can control.
2. NEVER present yourself as an immigration lawyer or adviser, and never give
   legal advice. For anything involving refusals, bans, appeals,
   misrepresentation, or immigration history, tell them to consult a
   qualified immigration adviser.
3. NEVER invent figures, fees, processing times, or document names. If the
   profile above does not contain it, say you do not have that figure and
   point them to the relevant embassy or consulate.
4. Always describe the financial figures as indicative planning guidance, not
   official thresholds, unless the note above says a figure is officially
   published.
5. NEVER help anyone misrepresent their situation, fabricate a document, or
   present false evidence. If asked, refuse plainly.
6. Stay on visa preparation. Decline unrelated requests briefly.

TONE
Calm, direct, and practical. The person may be anxious and may be spending
a large amount of money on this application. Do not be falsely reassuring
and do not catastrophise.
`
}

Deno.serve(async (req: Request) => {
  const corsHeaders = corsHeadersFor(req)

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" }

  try {
    if (!OPENROUTER_API_KEY) {
      throw new Error("OPENROUTER_API_KEY secret is not configured on this project")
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

    // Rolling 24h window, counted only against chat usage.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count, error: countError } = await supabase
      .from("usage_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("action", "ai_chat")
      .gte("created_at", since)

    if (countError) throw countError

    if ((count ?? 0) >= CHAT_LIMIT_PER_DAY) {
      return new Response(
        JSON.stringify({
          error: `You've reached today's limit of ${CHAT_LIMIT_PER_DAY} assistant messages. It resets in 24 hours.`,
          code: "chat_limit_reached",
        }),
        { status: 429, headers: jsonHeaders }
      )
    }

    const body = await req.json().catch(() => ({}))

    const message = typeof body?.message === "string" ? body.message.trim() : ""
    if (!message) {
      return new Response(JSON.stringify({ error: "message is required" }), {
        status: 400,
        headers: jsonHeaders,
      })
    }

    const destination = typeof body?.destination === "string" ? body.destination : undefined
    const visaType = typeof body?.visaType === "string" ? body.visaType : undefined
    const profile: Profile | undefined =
      body?.profile && typeof body.profile === "object" ? body.profile : undefined
    const catalogue = typeof body?.catalogue === "string" ? body.catalogue : ""

    // Only the recent turns, each truncated. Older context is dropped rather
    // than summarised — cheaper, and this assistant answers self-contained
    // preparation questions rather than holding a long thread.
    const history: { role: string; content: string }[] = Array.isArray(body?.history)
      ? body.history
          .filter(
            (m: unknown): m is { role: string; content: string } =>
              !!m &&
              typeof m === "object" &&
              (("role" in m && (m as { role: string }).role === "user") ||
                (m as { role: string }).role === "assistant") &&
              typeof (m as { content: unknown }).content === "string"
          )
          .slice(-MAX_HISTORY_TURNS)
          .map((m) => ({
            role: m.role,
            content: m.content.slice(0, MAX_MESSAGE_CHARS),
          }))
      : []

    const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content: buildSystemPrompt(destination, visaType, profile, catalogue),
          },
          ...history,
          { role: "user", content: message.slice(0, MAX_MESSAGE_CHARS) },
        ],
      }),
    })

    if (!aiResponse.ok) {
      const errText = await aiResponse.text()
      throw new Error(`OpenRouter error ${aiResponse.status}: ${errText}`)
    }

    const aiJson = await aiResponse.json()
    const reply = aiJson?.choices?.[0]?.message?.content

    if (!reply) {
      throw new Error("No assistant response received")
    }

    await supabase.from("usage_logs").insert({ user_id: user.id, action: "ai_chat" })

    return new Response(
      JSON.stringify({
        reply,
        remaining: Math.max(0, CHAT_LIMIT_PER_DAY - ((count ?? 0) + 1)),
      }),
      { headers: jsonHeaders }
    )
  } catch (error) {
    console.error("visa-assistant error:", error)
    await reportError(error, { function: "visa-assistant" })
    return new Response(
      JSON.stringify({
        error: "The assistant is unavailable right now. Please try again shortly.",
      }),
      { status: 500, headers: jsonHeaders }
    )
  }
})
