import { supabase } from "@/lib/supabaseClient"
import {
  DESTINATIONS,
  getVisaRequirementProfile,
  type DestinationKey,
  type VisaTypeKey,
} from "@/lib/visaRequirements"

export const VISA_TYPES: VisaTypeKey[] = [
  "Visitor Visa",
  "Student Visa",
  "Business Visa",
  "Work Visa",
]

export type ChatMessage = {
  role: "user" | "assistant"
  content: string
}

export type AssistantReply = {
  reply: string
  remaining: number
}

/**
 * A compact index of what Travora covers, used when the applicant hasn't
 * picked a destination yet. Deliberately excludes checklists and notes —
 * those are large, and at this point the assistant only needs to know what
 * it can talk about so it can ask the right clarifying question.
 */
function buildCatalogue(): string {
  return DESTINATIONS.map((destination) => {
    const funds = VISA_TYPES.map((visaType) => {
      const profile = getVisaRequirementProfile(visaType, destination)
      return `${visaType} (~US$${profile.minAvailableFundsUSD} funds)`
    }).join(", ")

    return `- ${destination}: ${funds}`
  }).join("\n")
}

/**
 * Sends a message to the grounded assistant.
 *
 * The requirement profile travels with the request rather than being copied
 * into the edge function, so visaRequirements.ts stays the single source of
 * truth. The same figures drive the score, the explorer and the chat — they
 * cannot drift apart and tell the applicant different things.
 */
export async function askAssistant(input: {
  message: string
  history: ChatMessage[]
  destination?: DestinationKey
  visaType?: VisaTypeKey
}): Promise<AssistantReply> {
  const hasContext = !!input.destination && !!input.visaType

  const profile = hasContext
    ? getVisaRequirementProfile(input.visaType, input.destination)
    : undefined

  const { data, error } = await supabase.functions.invoke("visa-assistant", {
    body: {
      message: input.message,
      history: input.history,
      destination: input.destination,
      visaType: input.visaType,
      profile: profile
        ? {
            documents: profile.documentChecklist,
            minMonthlyIncomeUSD: profile.minMonthlyIncomeUSD,
            minAvailableFundsUSD: profile.minAvailableFundsUSD,
            note: profile.note,
          }
        : undefined,
      catalogue: hasContext ? "" : buildCatalogue(),
    },
  })

  if (error) {
    // The real reason lives in the response body, not the generic
    // supabase-js message — surface it so a rate limit reads as a rate
    // limit rather than "non-2xx status code".
    if (error && typeof error === "object" && "context" in error) {
      const context = (error as { context?: Response }).context
      if (context && typeof context.json === "function") {
        try {
          const parsed = await context.json()
          if (parsed?.error) throw new Error(parsed.error as string)
        } catch (parseError) {
          if (parseError instanceof Error && parseError.message) throw parseError
        }
      }
    }

    throw new Error("The assistant is unavailable right now. Please try again shortly.")
  }

  return {
    reply: data?.reply ?? "",
    remaining: typeof data?.remaining === "number" ? data.remaining : 0,
  }
}
