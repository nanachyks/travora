import { describe, expect, it } from "vitest"
import { generateVisaAnalysis } from "@/lib/visaAnalysis"
import { makeFormData } from "./testUtils"

describe("generateVisaAnalysis", () => {
  it("finds only strengths for a fully strong profile, no risks", () => {
    const analysis = generateVisaAnalysis(makeFormData())
    expect(analysis.risks.length).toBe(0)
    expect(analysis.strengths.length).toBeGreaterThan(0)
  })

  it("flags unemployment as a risk with a matching recommendation", () => {
    const analysis = generateVisaAnalysis(makeFormData({ employment: "Unemployed" }))
    expect(analysis.risks.some((r) => r.toLowerCase().includes("employment"))).toBe(true)
    expect(analysis.recommendations.length).toBeGreaterThan(0)
  })

  it("flags a prior visa refusal as a risk with a matching recommendation", () => {
    const analysis = generateVisaAnalysis(makeFormData({ visaRefusal: "Yes" }))
    expect(analysis.risks.some((r) => r.toLowerCase().includes("refusal"))).toBe(true)
    expect(
      analysis.recommendations.some((r) => r.toLowerCase().includes("refusal"))
    ).toBe(true)
  })

  it("flags weak income as a risk, currency-aware", () => {
    const analysis = generateVisaAnalysis(
      makeFormData({ currency: "USD", monthlyIncome: 50, availableFunds: 50 })
    )
    expect(analysis.risks.length).toBeGreaterThan(0)
  })

  it("includes a destination-specific tip for a known destination", () => {
    const analysis = generateVisaAnalysis(makeFormData({ destination: "United Kingdom" }))
    expect(
      analysis.recommendations.some((r) => r.toLowerCase().includes("ties"))
    ).toBe(true)
  })

  it("doesn't add a destination tip for an unknown destination", () => {
    const strongProfile = makeFormData({ destination: "Atlantis" })
    const analysis = generateVisaAnalysis(strongProfile)
    // Fully strong profile + unknown destination => no recommendations at all
    expect(analysis.recommendations.length).toBe(0)
  })
})
