import type { VisaFormData } from "@/lib/types"

/**
 * Builds a complete, valid VisaFormData object for tests, with sensible
 * defaults that satisfy a "strong" application, so individual tests only
 * need to override the one or two fields they're exercising.
 */
export function makeFormData(overrides: Partial<VisaFormData> = {}): VisaFormData {
  return {
    nationality: "Ghanaian",
    destination: "United Kingdom",
    visaType: "Visitor Visa",
    purpose: "Tourism",
    duration: "2 weeks",
    employment: "Employed",
    occupation: "Software Engineer",
    currency: "GHS",
    monthlyIncome: 10000,
    availableFunds: 20000,
    savings: "Yes",
    travelHistory: "Yes",
    visaRefusal: "No",
    ties: [],
    documents: [],
    ...overrides,
  }
}
