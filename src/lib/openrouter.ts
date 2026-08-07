import { supabase } from "@/lib/supabaseClient"

const FALLBACK_RESULT = {
  score: 0,
  profileScore: 0,
  documentScore: 0,
  riskLevel: "Unknown",
  consistencyChecks: [] as string[],
  summary: "AI analysis unavailable.",
  documentsReviewed: [] as unknown[],
  extractedInformation: {},
  strengths: [] as string[],
  issues: ["AI document analysis failed."],
  missingDocuments: [] as string[],
  recommendations: ["Please try again later."],
  checklist: [] as unknown[],
  nextSteps: [] as string[],
}

/**
 * Runs Travora's AI visa-readiness analysis.
 *
 * The OpenRouter API key never touches the browser: this calls a Supabase
 * Edge Function ("analyze-document") which holds the key server-side,
 * enforces a per-user daily rate limit, and returns the parsed result.
 */
export async function analyzeWithAI(
  documentInfo: string,
  documentChecklist?: string[],
  applicationId?: string
) {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      throw new Error("You must be signed in to run AI document analysis.")
    }

    const { data, error } = await supabase.functions.invoke("analyze-document", {
      // applicationId lets the function check whether this application has
      // been unlocked before spending any free allowance on it.
      body: { documentInfo, documentChecklist, applicationId },
    })

    if (error) {
      throw error
    }

    return data
  } catch (error: unknown) {
    console.error(
      "OpenRouter Error:",
      error instanceof Error ? error.message : error
    )

    return FALLBACK_RESULT
  }
}
