import { describe, expect, it } from "vitest"
import {
  ALLOWED_SYMBOLS,
  MIN_PASSWORD_LENGTH,
  checkPassword,
  isWeakPasswordError,
} from "@/lib/password"

describe("checkPassword", () => {
  it("rejects an empty password without claiming any strength", () => {
    const result = checkPassword("")

    expect(result.valid).toBe(false)
    expect(result.strength).toBe(0)
    expect(result.strengthLabel).toBe("Too short")
  })

  it("rejects the old 6-character minimum", () => {
    // The previous policy allowed this everywhere in the app.
    expect(checkPassword("abc123").valid).toBe(false)
  })

  it("rejects a long password with no character variety", () => {
    expect(checkPassword("aaaaaaaaaaaaaaaa").valid).toBe(false)
  })

  it("accepts a password meeting every rule", () => {
    const result = checkPassword("Travora!2026")

    expect(result.valid).toBe(true)
    expect(result.error).toBeNull()
  })

  it("names the first unmet rule in the error", () => {
    const result = checkPassword("Sh0rt!")

    expect(result.valid).toBe(false)
    expect(result.error).toContain(`${MIN_PASSWORD_LENGTH} characters`)
  })

  it("requires an uppercase letter", () => {
    const result = checkPassword("travora!2026")

    expect(result.valid).toBe(false)
    expect(result.results.find((r) => r.id === "uppercase")?.passed).toBe(false)
  })

  it("requires a digit", () => {
    const result = checkPassword("TravoraPass!")

    expect(result.valid).toBe(false)
    expect(result.results.find((r) => r.id === "digit")?.passed).toBe(false)
  })

  it("requires a symbol", () => {
    const result = checkPassword("TravoraPass1")

    expect(result.valid).toBe(false)
    expect(result.results.find((r) => r.id === "symbol")?.passed).toBe(false)
  })

  it("accepts every symbol Supabase documents as allowed", () => {
    // Guards the escaping in the symbol rule: a naive character class would
    // let "-" form a range and silently reject valid passwords.
    for (const symbol of ALLOWED_SYMBOLS) {
      const password = `Travora12ab${symbol}`
      const result = checkPassword(password)

      expect(
        result.results.find((r) => r.id === "symbol")?.passed,
        `symbol ${symbol} should satisfy the symbol rule`
      ).toBe(true)
    }
  })

  it("never rates a policy-failing password above Fair", () => {
    // Someone with 4 of 5 rules met shouldn't see reassuring feedback for a
    // password the server will reject.
    const result = checkPassword("Travora123")

    expect(result.valid).toBe(false)
    expect(result.strength).toBeLessThanOrEqual(2)
  })

  it("rates a comfortably long valid password as Strong", () => {
    const result = checkPassword("Travora!2026Accra")

    expect(result.valid).toBe(true)
    expect(result.strengthLabel).toBe("Strong")
  })

  it("rates a just-valid password as Good, not Strong", () => {
    const result = checkPassword("Travora!23")

    expect(result.valid).toBe(true)
    expect(result.strengthLabel).toBe("Good")
  })
})

describe("isWeakPasswordError", () => {
  it("recognises Supabase's weak password error shapes", () => {
    expect(isWeakPasswordError("weak_password")).toBe(true)
    expect(isWeakPasswordError("WeakPasswordError")).toBe(true)
    expect(isWeakPasswordError("Password is too weak_password")).toBe(true)
  })

  it("ignores unrelated errors and empty input", () => {
    expect(isWeakPasswordError("Invalid login credentials")).toBe(false)
    expect(isWeakPasswordError(null)).toBe(false)
    expect(isWeakPasswordError(undefined)).toBe(false)
    expect(isWeakPasswordError("")).toBe(false)
  })
})
