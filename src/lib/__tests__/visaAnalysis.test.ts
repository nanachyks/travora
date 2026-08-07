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

  it("adds a Schengen-only insurance reminder for Schengen applicants", () => {
    const analysis = generateVisaAnalysis(makeFormData({ destination: "Schengen Europe" }))
    expect(
      analysis.recommendations.some((r) => r.includes("€30,000"))
    ).toBe(true)
  })

  it("does not add a Schengen insurance reminder for non-Schengen destinations", () => {
    const analysis = generateVisaAnalysis(makeFormData({ destination: "United Kingdom" }))
    expect(
      analysis.recommendations.some((r) => r.includes("€30,000"))
    ).toBe(false)
  })

  it("flags savings=No as a risk even when funds are strong", () => {
    const analysis = generateVisaAnalysis(makeFormData({ savings: "No" }))
    expect(analysis.risks.some((r) => r.toLowerCase().includes("savings"))).toBe(true)
  })

  it("flags an employment/occupation mismatch as a risk", () => {
    const analysis = generateVisaAnalysis(
      makeFormData({ employment: "Employed", occupation: "Retired" })
    )
    expect(analysis.risks.some((r) => r.toLowerCase().includes("occupation"))).toBe(true)
  })

  it("treats 'no travel history' + 'prior refusal' as a stronger weakness than either alone", () => {
    const alone = generateVisaAnalysis(makeFormData({ travelHistory: "No" }))
    const combined = generateVisaAnalysis(
      makeFormData({ travelHistory: "No", visaRefusal: "Yes" })
    )
    expect(combined.risks.length).toBeGreaterThan(alone.risks.length)
  })

  it("doesn't add a destination tip for an unknown destination", () => {
    const strongProfile = makeFormData({ destination: "Atlantis" })
    const analysis = generateVisaAnalysis(strongProfile)
    expect(analysis.recommendations.length).toBe(0)
  })
})