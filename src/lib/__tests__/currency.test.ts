import { describe, expect, it } from "vitest"
import { toUSD, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency"

describe("toUSD", () => {
  it("passes USD through unchanged", () => {
    expect(toUSD(100, "USD")).toBe(100)
  })

  it("converts GHS to a smaller USD amount", () => {
    const result = toUSD(1450, "GHS")
    expect(result).toBeCloseTo(100, 0)
  })

  it("converts GBP to a larger USD amount", () => {
    const result = toUSD(100, "GBP")
    expect(result).toBeGreaterThan(100)
  })

  it("scales linearly with amount", () => {
    expect(toUSD(200, "NGN")).toBeCloseTo(toUSD(100, "NGN") * 2, 5)
  })

  it("returns 0 for a 0 amount regardless of currency", () => {
    for (const currency of SUPPORTED_CURRENCIES) {
      expect(toUSD(0, currency)).toBe(0)
    }
  })
})

describe("formatCurrency", () => {
  it("never throws for any supported currency", () => {
    for (const currency of SUPPORTED_CURRENCIES) {
      expect(() => formatCurrency(1000, currency)).not.toThrow()
    }
  })

  it("returns a non-empty string containing the amount's digits", () => {
    const formatted = formatCurrency(1500, "USD")
    expect(formatted.length).toBeGreaterThan(0)
    expect(formatted).toMatch(/1[.,]?500|1500/)
  })

  it("falls back gracefully for a malformed currency code instead of throwing", () => {
    // @ts-expect-error - intentionally passing a malformed currency to test the catch fallback
    const formatted = formatCurrency(100, "NOTACURRENCY")
    expect(formatted).toContain("100")
  })
})
