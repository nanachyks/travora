/**
 * Password policy — the client-side mirror of the Supabase Auth settings.
 *
 * These rules MUST match Authentication → Sign In / Providers → Email in the
 * Supabase dashboard. The server is the real enforcer; this exists so a user
 * finds out what is required while typing, rather than after a failed
 * submit with a generic API error.
 *
 * Leaked-password checking (HaveIBeenPwned) is a Pro-plan feature and is not
 * active on this project. Length and character variety are what we have, so
 * the length floor is deliberately higher than Supabase's default of 6 —
 * length does more work against brute force than any character rule.
 */

/** Symbols Supabase Auth accepts. Kept identical to their documented set. */
export const ALLOWED_SYMBOLS = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~"

export const MIN_PASSWORD_LENGTH = 10

export type PasswordRule = {
  id: string
  label: string
  test: (password: string) => boolean
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: "length",
    label: `At least ${MIN_PASSWORD_LENGTH} characters`,
    test: (password) => password.length >= MIN_PASSWORD_LENGTH,
  },
  {
    id: "lowercase",
    label: "A lowercase letter",
    test: (password) => /[a-z]/.test(password),
  },
  {
    id: "uppercase",
    label: "An uppercase letter",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: "digit",
    label: "A number",
    test: (password) => /[0-9]/.test(password),
  },
  {
    id: "symbol",
    label: "A symbol",
    // Built from ALLOWED_SYMBOLS rather than a hand-written class, so the
    // two can't drift apart. Every character is escaped, which is harmless
    // inside a character class and avoids ranges forming by accident.
    test: (password) =>
      new RegExp(`[${ALLOWED_SYMBOLS.replace(/./g, (c) => `\\${c}`)}]`).test(
        password
      ),
  },
]

export type PasswordCheck = {
  /** Per-rule pass/fail, in display order. */
  results: { id: string; label: string; passed: boolean }[]
  /** True when every rule passes. */
  valid: boolean
  /** First unmet rule, phrased for a form error. Null when valid. */
  error: string | null
  /** 0-4, for the strength meter. Not a security measure — just feedback. */
  strength: 0 | 1 | 2 | 3 | 4
  strengthLabel: "Too short" | "Weak" | "Fair" | "Good" | "Strong"
}

/** Evaluates a password against the policy. Pure — safe to call on render. */
export function checkPassword(password: string): PasswordCheck {
  const results = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    passed: rule.test(password),
  }))

  const valid = results.every((result) => result.passed)
  const firstFailure = results.find((result) => !result.passed)

  // Strength is scored on top of the rules: meeting the policy is "Good",
  // and comfortably exceeding the length floor earns "Strong". A password
  // that fails the policy can never read above "Fair", so the meter never
  // reassures someone whose password will be rejected.
  const passedCount = results.filter((result) => result.passed).length

  let strength: PasswordCheck["strength"]

  if (password.length === 0) {
    strength = 0
  } else if (!valid) {
    strength = passedCount >= 4 ? 2 : 1
  } else if (password.length >= MIN_PASSWORD_LENGTH + 4) {
    strength = 4
  } else {
    strength = 3
  }

  const strengthLabel = (
    ["Too short", "Weak", "Fair", "Good", "Strong"] as const
  )[strength]

  return {
    results,
    valid,
    error: valid
      ? null
      : firstFailure
        ? `Password needs: ${firstFailure.label.toLowerCase()}.`
        : "Password doesn't meet the requirements.",
    strength,
    strengthLabel,
  }
}

/**
 * Recognises Supabase's WeakPasswordError at sign-in.
 *
 * Raising the policy doesn't invalidate existing passwords — people can
 * still sign in — but Supabase flags accounts below the new bar. Without
 * this the user just sees a raw API string and has no idea what to do.
 */
export function isWeakPasswordError(message?: string | null): boolean {
  if (!message) return false
  return /weak[_\s-]?password/i.test(message)
}
