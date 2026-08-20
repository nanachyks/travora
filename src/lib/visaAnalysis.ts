import {
  hasTripSavings,
  isFundsStrong,
  isIncomeStrong,
  isWeakTravelProfile,
  occupationMatchesEmployment,
  requiresMedicalInsurance,
} from "@/lib/visaScore"
import { getVisaRequirementProfile, isKnownDestination } from "@/lib/visaRequirements"
import type { VisaFormData } from "@/lib/types"

export function generateVisaAnalysis(formData: VisaFormData) {
  const strengths: string[] = []
  const risks: string[] = []
  const recommendations: string[] = []

  // Employment analysis
  if (formData.employment === "Employed") {
    strengths.push("Your employment status supports your application")
  } else if (formData.employment === "Self-employed") {
    strengths.push("Your business activity can support your travel profile")
  } else {
    risks.push("Your employment situation may require stronger supporting evidence")
    recommendations.push(
      "Provide additional proof of financial stability or strong reasons to return"
    )
  }

  // Employment/occupation consistency — catches forms filled in carelessly.
  if (
    (formData.employment === "Employed" || formData.employment === "Self-employed") &&
    !occupationMatchesEmployment(formData)
  ) {
    risks.push("Your employment status and occupation field don't agree")
    recommendations.push(
      "Double-check the occupation field — officers expect it to match your employment status"
    )
  }

  // Income analysis (currency-aware, not tied to one country's currency)
  if (isIncomeStrong(formData)) {
    strengths.push("Your income level supports financial readiness")
  } else {
    risks.push("Your income evidence may need strengthening")
    recommendations.push("Include additional financial support documents")
  }

  // Funds analysis
  if (isFundsStrong(formData)) {
    strengths.push("Your available funds show preparation for the trip")
  } else {
    risks.push("Available travel funds appear limited")
    recommendations.push("Build stronger savings evidence before applying")
  }

  // Savings is a softer signal than `availableFunds`, but a "No" here is
  // worth surfacing as a recommendation even when the funds bar passes.
  if (!hasTripSavings(formData)) {
    risks.push("No personal savings earmarked for this trip")
    recommendations.push(
      "Show personal savings history on your bank statements, not just current balance"
    )
  }

  // Travel history
  if (formData.travelHistory === "Yes") {
    strengths.push("Previous travel history strengthens your profile")
  } else {
    risks.push("Limited travel history may affect application confidence")
  }

  // Visa refusal
  if (formData.visaRefusal === "Yes") {
    risks.push("Previous visa refusal requires careful explanation")
    recommendations.push("Prepare a clear explanation addressing the previous refusal")
  }

  if (isWeakTravelProfile(formData)) {
    risks.push("No prior travel combined with a prior refusal is the weakest possible travel profile")
    recommendations.push(
      "Consider applying for a short, lower-risk trip first to build a travel record"
    )
  }

  // Schengen-only reminder that is easy to miss when preparing documents.
  if (requiresMedicalInsurance(formData)) {
    recommendations.push(
      "Schengen visas require travel medical insurance with at least €30,000 medical/repatriation coverage"
    )
  }

  // Destination + visa-type specific tip (informational, not scored)
  if (isKnownDestination(formData.destination)) {
    const { note } = getVisaRequirementProfile(formData.visaType, formData.destination)
    recommendations.push(note)
  }

  return {
    strengths,
    risks,
    recommendations,
  }
}