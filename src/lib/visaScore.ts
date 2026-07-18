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
