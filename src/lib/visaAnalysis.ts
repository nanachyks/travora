import { isFundsStrong, isIncomeStrong } from "@/lib/visaScore"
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
