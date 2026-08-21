export type VisaTypeKey = "Visitor Visa" | "Student Visa" | "Business Visa" | "Work Visa"

export type DestinationKey =
  | "United Kingdom"
  | "United States"
  | "Canada"
  | "Schengen Europe"
  | "United Arab Emirates"

export interface VisaRequirementProfile {
  /** Document types Travora checks for, in the order shown to the applicant. */
  documentChecklist: string[]
  /** "Strong" bar for monthly income, in USD, used regardless of the applicant's currency. */
  minMonthlyIncomeUSD: number
  /** "Strong" bar for available trip/tuition/settlement funds, in USD. */
  minAvailableFundsUSD: number
  /** Destination + visa-type specific guidance, shown alongside the checklist. */
  note: string
}

const DEFAULT_DESTINATION: DestinationKey = "United Kingdom"
const DEFAULT_VISA_TYPE: VisaTypeKey = "Visitor Visa"

// Illustrative, not legal advice: real requirements vary by embassy/consulate
// and change over time — always confirm with the relevant embassy before
// applying. Figures are anchored to published rules where they exist (UK
// student maintenance, Canada's IRCC funds requirement, the Schengen-wide
// insurance minimum) and are a reasonable planning cushion elsewhere.
const VISA_REQUIREMENTS: Record<DestinationKey, Record<VisaTypeKey, VisaRequirementProfile>> = {
  "United Kingdom": {
    "Visitor Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Visa Application Form",
        "Bank Statement",
        "Employment Letter",
        "Proof of Ties (property, family, employment)",
        "Travel Itinerary",
        "Invitation Letter",
        "Previous Visas",
      ],
      minMonthlyIncomeUSD: 400,
      minAvailableFundsUSD: 500,
      note: "The UK doesn't publish a minimum bank balance for visitor visas — officers weigh proof of strong ties to Ghana (property, family, employment) more heavily than a specific figure.",
    },
    "Student Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "CAS (Confirmation of Acceptance for Studies)",
        "Bank Statement (28-day rule)",
        "Tuition Fee Payment Receipt",
        "Academic Transcript",
        "TB Test Certificate",
        "Previous Visas",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 13500,
      note: "Under the 2025-26 rules, funds must cover £1,171/month outside London (£1,529 in London) for up to 9 months, held for 28 consecutive days, on top of any tuition still owed.",
    },
    "Business Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Visa Application Form",
        "Bank Statement",
        "Business Registration",
        "Invitation Letter from UK Company",
        "Travel Itinerary",
        "Previous Visas",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 600,
      note: "Bring a formal invitation letter from the UK company you're visiting — it carries more weight than the bank balance for short business trips.",
    },
    "Work Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Certificate of Sponsorship",
        "Employment Contract",
        "Educational Certificates",
        "Criminal Record Certificate",
        "TB Test Certificate",
        "Bank Statement",
      ],
      minMonthlyIncomeUSD: 400,
      minAvailableFundsUSD: 1600,
      note: "Skilled Worker visas need a Certificate of Sponsorship from a licensed UK employer. If your employer confirms maintenance, the ~£1,270 personal funds requirement is usually waived.",
    },
  },
  "United States": {
    "Visitor Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "DS-160 Confirmation Page",
        "Visa Interview Appointment Letter",
        "Bank Statement",
        "Employment Letter",
        "Proof of Ties (property, family, employment)",
        "Travel Itinerary",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 1000,
      note: "The US doesn't publish a minimum balance either — every applicant attends an in-person interview where the officer assesses sufficient funds and strong ties to Ghana under INA 214(b). Bring physical copies of every document.",
    },
    "Student Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Form I-20",
        "SEVIS Fee Payment Receipt",
        "DS-160 Confirmation Page",
        "Bank Statement / Affidavit of Financial Support",
        "Admission Letter",
        "Academic Transcript",
      ],
      minMonthlyIncomeUSD: 800,
      minAvailableFundsUSD: 25000,
      note: "Funds must cover your school's full cost of attendance for one year, as stated on your I-20 — this commonly ranges from $25,000 to $60,000+ depending on the institution.",
    },
    "Business Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "DS-160 Confirmation Page",
        "Bank Statement",
        "Business Registration",
        "Invitation Letter from US Company",
        "Travel Itinerary",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 1000,
      note: "B-1 business visitors face the same interview and 214(b) assessment as tourist applicants — a clear letter from the hosting US company helps.",
    },
    "Work Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Approved Petition (Form I-797)",
        "Employment Contract",
        "Educational Certificates",
        "Bank Statement",
      ],
      minMonthlyIncomeUSD: 400,
      minAvailableFundsUSD: 1500,
      note: "US work visas (e.g. H-1B) require a US employer to file and win an approved petition before you can even apply — this is employer-driven and, for H-1B, subject to an annual lottery cap.",
    },
  },
  Canada: {
    "Visitor Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Bank Statement",
        "Invitation Letter",
        "Travel Itinerary",
        "Proof of Ties (property, family, employment)",
        "Biometrics",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 1500,
      note: "IRCC doesn't publish one fixed figure for visitor visas — show funds that comfortably cover your stay plus a return ticket.",
    },
    "Student Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Letter of Acceptance",
        "Bank Statement or GIC",
        "Tuition Payment Receipt",
        "Provincial Attestation Letter (PAL)",
        "Academic Transcript",
        "Medical Exam",
      ],
      minMonthlyIncomeUSD: 700,
      minAvailableFundsUSD: 16500,
      note: "IRCC raised the living-cost requirement to CAD $22,895/year (single applicant, outside Quebec) effective September 2025 — that's on top of your first year's tuition, and you'll also need a Provincial Attestation Letter under the current study permit cap.",
    },
    "Business Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Bank Statement",
        "Business Registration",
        "Invitation Letter from Canadian Company",
        "Travel Itinerary",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 1500,
      note: "Treated like a visitor visa for funds purposes — a formal invitation letter from the Canadian company strengthens the application.",
    },
    "Work Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Job Offer Letter / LMIA",
        "Employment Contract",
        "Educational Certificates",
        "Police Clearance Certificate",
        "Medical Exam",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 2000,
      note: "Most Canadian work permits need a Labour Market Impact Assessment (LMIA) from the employer, unless the role is LMIA-exempt — confirm which applies to your job offer.",
    },
  },
  "Schengen Europe": {
    "Visitor Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Visa Application Form",
        "Travel Medical Insurance (min. €30,000 coverage)",
        "Flight Reservation",
        "Hotel Reservation",
        "Bank Statement",
        "Proof of Ties (property, family, employment)",
        "Invitation Letter",
      ],
      minMonthlyIncomeUSD: 400,
      minAvailableFundsUSD: 700,
      note: "Every Schengen state requires the same €30,000 minimum medical/repatriation insurance under EU rules — the daily funds guideline itself varies by the specific country you apply through.",
    },
    "Student Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Admission Letter",
        "Blocked Account Statement",
        "Travel Medical Insurance",
        "Academic Transcript",
        "Proof of Accommodation",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 12800,
      note: "Figure follows Germany's blocked-account (Sperrkonto) requirement, a common reference point for Schengen study visas — the exact account type and amount differ by member state, so confirm with the specific country's consulate.",
    },
    "Business Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Travel Medical Insurance (min. €30,000 coverage)",
        "Invitation Letter from EU Company",
        "Business Registration",
        "Bank Statement",
        "Flight Reservation",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 700,
      note: "Same €30,000 insurance minimum as a visitor visa applies, plus a formal invitation letter from the hosting company.",
    },
    "Work Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Employment Contract",
        "Work Permit / Blue Card Documentation",
        "Educational Certificates",
        "Travel Medical Insurance",
      ],
      minMonthlyIncomeUSD: 500,
      minAvailableFundsUSD: 1500,
      note: "This is a national visa issued by the specific member state, not a Schengen-wide process — your employer's sponsorship and that country's work permit rules (e.g. the EU Blue Card) determine the requirements.",
    },
  },
  "United Arab Emirates": {
    "Visitor Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Flight Reservation",
        "Hotel Reservation / Sponsor Letter",
        "Bank Statement",
      ],
      minMonthlyIncomeUSD: 300,
      minAvailableFundsUSD: 800,
      note: "UAE visitor visas are usually processed quickly but need either a confirmed hotel booking or a UAE-based sponsor.",
    },
    "Student Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Admission Letter",
        "Tuition Payment Receipt",
        "Sponsor Letter",
        "Proof of Accommodation",
        "Medical Fitness Test",
      ],
      minMonthlyIncomeUSD: 300,
      minAvailableFundsUSD: 4000,
      note: "Funds needed vary by institution — most UAE universities require proof of paid tuition plus a parent or institutional sponsor letter covering living costs.",
    },
    "Business Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Invitation Letter / Trade License Copy",
        "Bank Statement",
        "Flight Reservation",
      ],
      minMonthlyIncomeUSD: 400,
      minAvailableFundsUSD: 800,
      note: "A trade license copy or invitation letter from your UAE sponsor company speeds up processing.",
    },
    "Work Visa": {
      documentChecklist: [
        "Passport Bio Page",
        "Employment Contract / Offer Letter",
        "Educational Certificate Attestation",
        "Medical Fitness Test",
        "Police Clearance Certificate",
      ],
      minMonthlyIncomeUSD: 200,
      minAvailableFundsUSD: 500,
      note: "UAE employment visas are employer-sponsored — your company typically covers the labour card and Emirates ID process, so personal funds required are minimal.",
    },
  },
}

export const DESTINATIONS = Object.keys(VISA_REQUIREMENTS) as DestinationKey[]

export function isKnownDestination(destination?: string): destination is DestinationKey {
  return !!destination && destination in VISA_REQUIREMENTS
}

/**
 * Looks up the requirement profile for a destination + visa type pair.
 * Falls back to the Visitor Visa / United Kingdom profile for any
 * unrecognized or missing value, so callers always get a usable checklist.
 */
export function getVisaRequirementProfile(
  visaType?: string,
  destination?: string
): VisaRequirementProfile {
  const destinationKey = isKnownDestination(destination) ? destination : DEFAULT_DESTINATION
  const profiles = VISA_REQUIREMENTS[destinationKey]
  const visaTypeKey = visaType && visaType in profiles ? (visaType as VisaTypeKey) : DEFAULT_VISA_TYPE

  return profiles[visaTypeKey]
}

/**
 * Every visa type Travora covers. Derived from the requirement table rather
 * than written out again, so a new type cannot exist in the data while being
 * missing from a form.
 */
export const VISA_TYPES = Object.keys(
  VISA_REQUIREMENTS[DEFAULT_DESTINATION]
) as VisaTypeKey[]

export function isKnownVisaType(visaType?: string): visaType is VisaTypeKey {
  return !!visaType && (VISA_TYPES as string[]).includes(visaType)
}

/** "United Kingdom" -> "united-kingdom". Used in requirement page URLs. */
export function toSlug(value: string): string {
  return value.toLowerCase().replace(/\s+/g, "-")
}

export function destinationFromSlug(slug?: string): DestinationKey | undefined {
  return DESTINATIONS.find((d) => toSlug(d) === slug)
}

export function visaTypeFromSlug(slug?: string): VisaTypeKey | undefined {
  return VISA_TYPES.find((v) => toSlug(v) === slug)
}

/**
 * Every destination + visa type pair, for generating the requirement pages
 * and the sitemap. Twenty today; four more per destination added.
 */
export function allRequirementPairs(): { destination: DestinationKey; visaType: VisaTypeKey }[] {
  return DESTINATIONS.flatMap((destination) =>
    VISA_TYPES.map((visaType) => ({ destination, visaType }))
  )
}
