export type VisaTypeKey = "Visitor Visa" | "Student Visa" | "Business Visa" | "Work Visa"

export interface VisaRequirementProfile {
  /** Document types Travora checks for, in the order shown to the applicant. */
  documentChecklist: string[]
  /** "Strong" bar for monthly income, in USD, used regardless of the applicant's currency. */
  minMonthlyIncomeUSD: number
  /** "Strong" bar for available trip/tuition funds, in USD. */
  minAvailableFundsUSD: number
}

// Illustrative, not legal advice: real requirements vary by embassy and
// change over time. These profiles exist so the checklist and financial
// bar reflect the kind of visa being applied for, instead of one flat
// rule for every applicant.
const VISA_REQUIREMENT_PROFILES: Record<VisaTypeKey, VisaRequirementProfile> = {
  "Visitor Visa": {
    documentChecklist: [
      "Passport Bio Page",
      "Visa Application Form",
      "Bank Statement",
      "Employment Letter",
      "Hotel Reservation",
      "Flight Reservation",
      "Invitation Letter",
      "Previous Visas",
    ],
    minMonthlyIncomeUSD: 350,
    minAvailableFundsUSD: 350,
  },
  "Student Visa": {
    documentChecklist: [
      "Passport Bio Page",
      "Visa Application Form",
      "Bank Statement",
      "Admission Letter",
      "Academic Transcript",
      "Flight Reservation",
      "Hotel Reservation",
      "Previous Visas",
    ],
    // Students typically need to show funds covering tuition + living
    // costs, not just a short trip, so the bar is meaningfully higher.
    minMonthlyIncomeUSD: 500,
    minAvailableFundsUSD: 2500,
  },
  "Business Visa": {
    documentChecklist: [
      "Passport Bio Page",
      "Visa Application Form",
      "Bank Statement",
      "Business Registration",
      "Invitation Letter",
      "Flight Reservation",
      "Hotel Reservation",
      "Previous Visas",
    ],
    minMonthlyIncomeUSD: 500,
    minAvailableFundsUSD: 500,
  },
  "Work Visa": {
    documentChecklist: [
      "Passport Bio Page",
      "Visa Application Form",
      "Job Offer Letter",
      "Employment Contract",
      "Educational Certificates",
      "Police Clearance Certificate",
      "Medical Examination Report",
      "Bank Statement",
    ],
    // A confirmed job offer/sponsorship typically covers ongoing income,
    // so the bar here is about relocation-readiness funds rather than a
    // student-level cushion — lower than Student Visa, higher than a
    // short Visitor trip.
    minMonthlyIncomeUSD: 400,
    minAvailableFundsUSD: 1500,
  },
}

const DEFAULT_PROFILE = VISA_REQUIREMENT_PROFILES["Visitor Visa"]

export function getVisaRequirementProfile(visaType?: string): VisaRequirementProfile {
  if (visaType && visaType in VISA_REQUIREMENT_PROFILES) {
    return VISA_REQUIREMENT_PROFILES[visaType as VisaTypeKey]
  }

  return DEFAULT_PROFILE
}

// Contextual tips only — never used to score the application, since real
// per-country rules are more nuanced than a single line can capture.
const DESTINATION_NOTES: Record<string, string> = {
  "United Kingdom":
    "UK visitor visas commonly weigh proof of strong ties to your home country, such as property, family, or employment.",
  "United States":
    "US visas typically require an in-person embassy interview — bring physical copies of every document.",
  Canada:
    "Canada may require biometrics or a medical exam depending on your visa type and country of residence.",
  "Schengen Europe":
    "Schengen visas require travel insurance covering the full stay with at least €30,000 in medical coverage.",
  "United Arab Emirates":
    "UAE visas are often processed quickly but may require a UAE-based sponsor or confirmed hotel booking.",
}

export function getDestinationNote(destination?: string): string | null {
  if (!destination) return null

  return DESTINATION_NOTES[destination] ?? null
}
