import { describe, expect, it } from "vitest"
import {
  buildMissingRequiredSummary,
  calculateVisaScore,
  hasTripSavings,
  isFundsStrong,
  isIncomeStrong,
  isWeakTravelProfile,
  occupationMatchesEmployment,
  requiresMedicalInsurance,
  scoreTier,
} from "@/lib/visaScore"
import { makeFormData } from "./testUtils"

describe("calculateVisaScore", () => {
  it("scores a fully strong application at 100", () => {
    const formData = makeFormData()
    expect(calculateVisaScore(formData)).toBe(100)
  })

  it("scores a fully weak application at 0", () => {
    const formData = makeFormData({
      employment: "Unemployed",
      monthlyIncome: 0,
      availableFunds: 0,
      travelHistory: "No",
      visaRefusal: "Yes",
    })
    expect(calculateVisaScore(formData)).toBe(0)
  })

  it("deducts exactly 20 points for unemployment, all else strong", () => {
    const formData = makeFormData({ employment: "Unemployed" })
    expect(calculateVisaScore(formData)).toBe(80)
  })

  it("deducts exactly 20 points for a prior visa refusal, all else strong", () => {
    const formData = makeFormData({ visaRefusal: "Yes" })
    expect(calculateVisaScore(formData)).toBe(80)
  })

  it("deducts exactly 20 points for no travel history, all else strong", () => {
    const formData = makeFormData({ travelHistory: "No" })
    expect(calculateVisaScore(formData)).toBe(80)
  })

  it("is currency-aware: an equally strong income in a different currency scores the same", () => {
    const inGHS = makeFormData({ currency: "GHS", monthlyIncome: 10000, availableFunds: 10000 })
    const inUSD = makeFormData({ currency: "USD", monthlyIncome: 700, availableFunds: 700 })
    expect(calculateVisaScore(inGHS)).toBe(calculateVisaScore(inUSD))
  })

  it("scales the income/funds bar by visa type: the same funds can be strong for a visitor visa but weak for a student visa", () => {
    const formData = makeFormData({
      visaType: "Student Visa",
      currency: "USD",
      monthlyIncome: 400,
      availableFunds: 1000,
    })

    const visitorEquivalent = { ...formData, visaType: "Visitor Visa" }

    expect(isFundsStrong(formData)).toBe(false)
    expect(isFundsStrong(visitorEquivalent)).toBe(true)
  })

  it("scales the funds bar by destination: the same funds can be strong for a UK visitor visa but weak for a US student visa", () => {
    const usStudent = makeFormData({
      destination: "United States",
      visaType: "Student Visa",
      currency: "USD",
      availableFunds: 5000,
    })

    const ukVisitor = { ...usStudent, destination: "United Kingdom", visaType: "Visitor Visa" }

    expect(isFundsStrong(usStudent)).toBe(false)
    expect(isFundsStrong(ukVisitor)).toBe(true)
  })
})

describe("isIncomeStrong / isFundsStrong", () => {
  it("treats income exactly at the USD threshold as strong", () => {
    const formData = makeFormData({ visaType: "Visitor Visa", currency: "USD", monthlyIncome: 400 })
    expect(isIncomeStrong(formData)).toBe(true)
  })

  it("treats income just below the USD threshold as weak", () => {
    const formData = makeFormData({ visaType: "Visitor Visa", currency: "USD", monthlyIncome: 399 })
    expect(isIncomeStrong(formData)).toBe(false)
  })
})

describe("occupationMatchesEmployment", () => {
  it("matches an Employed applicant with a real occupation", () => {
    expect(
      occupationMatchesEmployment(
        makeFormData({ employment: "Employed", occupation: "Private employee" })
      )
    ).toBe(true)
  })

  it("rejects an Employed applicant who picked 'Not applicable'", () => {
    expect(
      occupationMatchesEmployment(
        makeFormData({ employment: "Employed", occupation: "Not applicable" })
      )
    ).toBe(false)
  })

  it("rejects a Student applicant who picked an Employed occupation", () => {
    expect(
      occupationMatchesEmployment(
        makeFormData({ employment: "Student", occupation: "Private employee" })
      )
    ).toBe(false)
  })

  it("matches a Student applicant with the 'Student' occupation", () => {
    expect(
      occupationMatchesEmployment(
        makeFormData({ employment: "Student", occupation: "Student" })
      )
    ).toBe(true)
  })

  it("rejects a Retired applicant whose occupation is Freelancer", () => {
    expect(
      occupationMatchesEmployment(
        makeFormData({ employment: "Retired", occupation: "Freelancer" })
      )
    ).toBe(false)
  })
})

describe("hasTripSavings", () => {
  it("is true only when savings is Yes", () => {
    expect(hasTripSavings(makeFormData({ savings: "Yes" }))).toBe(true)
    expect(hasTripSavings(makeFormData({ savings: "No" }))).toBe(false)
  })
})

describe("requiresMedicalInsurance", () => {
  it("is true for Schengen Europe only", () => {
    expect(requiresMedicalInsurance(makeFormData({ destination: "Schengen Europe" }))).toBe(true)
    expect(requiresMedicalInsurance(makeFormData({ destination: "United Kingdom" }))).toBe(false)
    expect(requiresMedicalInsurance(makeFormData({ destination: "United States" }))).toBe(false)
    expect(requiresMedicalInsurance(makeFormData({ destination: "Canada" }))).toBe(false)
    expect(requiresMedicalInsurance(makeFormData({ destination: "United Arab Emirates" }))).toBe(false)
  })
})

describe("isWeakTravelProfile", () => {
  it("is true only when both travel history is No and there is a prior refusal", () => {
    expect(
      isWeakTravelProfile(makeFormData({ travelHistory: "No", visaRefusal: "Yes" }))
    ).toBe(true)
    expect(
      isWeakTravelProfile(makeFormData({ travelHistory: "Yes", visaRefusal: "Yes" }))
    ).toBe(false)
    expect(
      isWeakTravelProfile(makeFormData({ travelHistory: "No", visaRefusal: "No" }))
    ).toBe(false)
  })
})

describe("buildMissingRequiredSummary", () => {
  it("flags a checklist item as missing when no uploaded filename matches any of its keywords", () => {
    const summary = buildMissingRequiredSummary(
      ["Bank Statement", "Passport Bio Page"],
      [{ name: "scan001.pdf" }]
    )
    expect(summary.missing).toEqual(["Bank Statement", "Passport Bio Page"])
  })

  it("treats a checklist item as present when a filename contains one of its keywords", () => {
    const summary = buildMissingRequiredSummary(
      ["Bank Statement", "Passport Bio Page"],
      [{ name: "bank-statement-may.pdf" }, { name: "passport.pdf" }]
    )
    expect(summary.missing).toEqual([])
  })

  it("is case-insensitive", () => {
    const summary = buildMissingRequiredSummary(
      ["Passport Bio Page"],
      [{ name: "PASSPORT.PDF" }]
    )
    expect(summary.missing).toEqual([])
  })
})

describe("scoreTier", () => {
  it("uses the same 80 / 50 thresholds the rest of the UI uses", () => {
    expect(scoreTier(100)).toBe("strong")
    expect(scoreTier(80)).toBe("strong")
    expect(scoreTier(79)).toBe("medium")
    expect(scoreTier(50)).toBe("medium")
    expect(scoreTier(49)).toBe("weak")
    expect(scoreTier(0)).toBe("weak")
  })
})