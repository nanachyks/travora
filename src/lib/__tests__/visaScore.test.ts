import { describe, expect, it } from "vitest"
import { calculateVisaScore, isFundsStrong, isIncomeStrong } from "@/lib/visaScore"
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
