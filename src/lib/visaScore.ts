import { toUSD } from "@/lib/currency"
import { getVisaRequirementProfile } from "@/lib/visaRequirements"
import type { VisaFormData } from "@/lib/types"

export function isIncomeStrong(
  formData: Pick<VisaFormData, "monthlyIncome" | "currency" | "visaType" | "destination">
) {
  const profile = getVisaRequirementProfile(formData.visaType, formData.destination)
  return toUSD(formData.monthlyIncome, formData.currency) >= profile.minMonthlyIncomeUSD
}

export function isFundsStrong(
  formData: Pick<VisaFormData, "availableFunds" | "currency" | "visaType" | "destination">
) {
  const profile = getVisaRequirementProfile(formData.visaType, formData.destination)
  return toUSD(formData.availableFunds, formData.currency) >= profile.minAvailableFundsUSD
}

/**
 * True when the applicant reports having personal savings earmarked for
 * the trip (a soft "yes" signal in addition to the hard available-funds
 * number). The AI review prompt uses this too.
 */
export function hasTripSavings(formData: Pick<VisaFormData, "savings">) {
  return formData.savings === "Yes"
}

/**
 * True when the applicant's employment status is paired with a
 * occupation that actually describes that status. A mismatch — e.g.
 * "Employed" with "Retired" or "Not applicable" — usually indicates
 * the form was filled in carelessly and weakens the application.
 */
export function occupationMatchesEmployment(
  formData: Pick<VisaFormData, "employment" | "occupation">
) {
  const status = formData.employment
  const role = formData.occupation

  if (status === "Student" && role !== "Student") return false
  if (status === "Retired" && role !== "Retired") return false
  if (status === "Unemployed" && role !== "Not applicable") return false
  if (
    (status === "Employed" || status === "Self-employed") &&
    (role === "Not applicable" || role === "Retired" || role === "Student")
  ) {
    return false
  }

  return true
}

/**
 * True when the applicant's destination requires a Schengen-style travel
 * medical insurance with the €30,000 minimum medical/repatriation
 * coverage. Used to surface a recommendation the applicant might miss
 * before submitting.
 */
export function requiresMedicalInsurance(
  formData: Pick<VisaFormData, "destination">
) {
  return formData.destination === "Schengen Europe"
}

/**
 * True for applicants who should think about a prior refusal, even if
 * they answered "No" — e.g. if they also have no travel history at all.
 * Keeps the scoring explainable: a refusal + no history is much weaker
 * than a refusal with a strong history.
 */
export function isWeakTravelProfile(
  formData: Pick<VisaFormData, "travelHistory" | "visaRefusal">
) {
  return formData.travelHistory === "No" && formData.visaRefusal === "Yes"
}

/**
 * Rule-based readiness score (0-100), used for instant feedback before the
 * AI document analysis runs. Currency-aware, and the income/funds bar
 * scales with visa type and destination (e.g. student visas need to show
 * more funds than a short visitor trip, and the UK/Canada bars differ) via
 * visaRequirements.ts.
 */
export function calculateVisaScore(formData: VisaFormData): number {
  let score = 0

  if (formData.employment !== "Unemployed") {
    score += 20
  }

  if (isIncomeStrong(formData)) {
    score += 20
  }

  if (isFundsStrong(formData)) {
    score += 20
  }

  if (formData.travelHistory === "Yes") {
    score += 20
  }

  if (formData.visaRefusal === "No") {
    score += 20
  }

  return score
}
/**
 * Returns the checklist items that don't appear to be represented in the
 * uploaded file list (filename keyword check). Used by the Document Review
 * page to summarize what's still missing before the AI runs its own,
 * deeper OCR-based classification.
 */
export function buildMissingRequiredSummary(
  requiredDocuments: string[],
  files: { name: string }[]
): { missing: string[] } {
  const uploadedNames = files.map((file) => file.name.toLowerCase())

  const matches = (need: string) => {
    const keywords = need
      .toLowerCase()
      .split(/[\s/()-]+/)
      .filter((word) => word.length > 3)

    return keywords.some((keyword) =>
      uploadedNames.some((name) => name.includes(keyword))
    )
  }

  const missing = requiredDocuments.filter((doc) => !matches(doc))

  return { missing }
}
/**
 * Maps a 0-100 readiness score to a UI tier. Keeps the thresholds in one
 * place so badges, progress bars, and PDF reports stay in sync.
 */
export function scoreTier(score: number): "strong" | "medium" | "weak" {
  if (score >= 80) return "strong"
  if (score >= 50) return "medium"
  return "weak"
}