import type { SupportedCurrency } from "@/lib/currency"

export type EmploymentStatus =
  | "Employed"
  | "Self-employed"
  | "Student"
  | "Retired"
  | "Unemployed"

export type YesNo = "Yes" | "No"

export interface VisaFormData {
  nationality: string
  destination: string
  visaType: string
  purpose: string
  duration: string

  employment: EmploymentStatus
  occupation: string

  /** Home currency the applicant reports income/funds in. */
  currency: SupportedCurrency
  /** Monthly income, in `currency` units (not USD). */
  monthlyIncome: number
  /** Funds available for the trip, in `currency` units (not USD). */
  availableFunds: number

  savings: YesNo
  travelHistory: YesNo
  visaRefusal: YesNo

  ties: string[]
  documents: string[]
}
