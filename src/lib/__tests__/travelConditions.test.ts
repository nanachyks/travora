import { describe, expect, it } from "vitest"
import { z } from "zod"

import {
  CONDITIONS_FRESH_DAYS,
  allTravelConditions,
  conditionsAreStale,
  conditionsCheckedAt,
  conditionsFor,
  figureFlagsFor,
} from "@/lib/travelConditions"
import { DESTINATIONS, VISA_TYPES } from "@/lib/visaRequirements"

/**
 * The gate on the morning agent.
 *
 * The agent opens a pull request; it never merges one. This suite is what
 * makes that review meaningful — a malformed, unsourced, undated or
 * plausibly-invented entry turns the PR red before a human reads a word of
 * it. Loosen a rule here only with the care you would loosen a payment
 * check: the reviewer's attention is the only other thing standing between a
 * hallucinated visa figure and a paying applicant.
 */

/** Date-only, and a real calendar date — "2026-02-31" must not pass. */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be a YYYY-MM-DD date")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
  }, "must be a real calendar date")

/**
 * Sources have to be official, or one of a few named organisations that
 * report on immigration policy for a living.
 *
 * This is the anti-slop control. Left open, a web-searching agent will
 * happily cite a visa-agency content farm that invented a figure for SEO,
 * and the citation makes the invention look researched.
 */
const OFFICIAL_SUFFIXES = [
  ".gov",
  ".gov.uk",
  ".gc.ca",
  ".canada.ca",
  ".europa.eu",
  ".gouv.fr",
  ".gov.ae",
  ".u.ae",
  ".gov.gh",
  ".gov.ie",
  ".admin.ch",
  ".int",
]

/** Non-government sources judged reliable enough to cite. Add deliberately. */
const SECONDARY_ALLOWLIST = ["abta.com", "fragomen.com", "cicnews.com"]

function isAllowedSource(rawUrl: string): boolean {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return false
  }
  if (url.protocol !== "https:") return false

  const host = url.hostname.toLowerCase()
  const official = OFFICIAL_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
  )
  const secondary = SECONDARY_ALLOWLIST.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  )
  return official || secondary
}

const sourceSchema = z.object({
  name: z.string().min(3).max(120),
  url: z
    .string()
    .refine(isAllowedSource, "must be an https URL on an official or allowlisted domain"),
})

const conditionSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be a kebab-case slug")
      .max(60),
    destination: z.enum(DESTINATIONS as [string, ...string[]]),
    visaTypes: z.union([
      z.literal("all"),
      z.array(z.enum(VISA_TYPES as [string, ...string[]])).nonempty(),
    ]),
    severity: z.enum(["action-required", "planned", "informational"]),
    // Long enough to say something, short enough that nobody pastes an article.
    headline: z.string().min(12).max(110),
    detail: z.string().min(40).max(700),
    effectiveFrom: isoDate.optional(),
    publishedAt: isoDate,
    expiresAt: isoDate.optional(),
    source: sourceSchema,
    primarySourceVerified: z.boolean(),
    verifiedAt: isoDate,
  })
  .strict()

const figureFlagSchema = z
  .object({
    destination: z.enum(DESTINATIONS as [string, ...string[]]),
    visaType: z.enum(VISA_TYPES as [string, ...string[]]),
    field: z.enum([
      "minMonthlyIncomeUSD",
      "minAvailableFundsUSD",
      "documentChecklist",
      "note",
    ]),
    currentValue: z.string().min(1).max(400),
    observedValue: z.string().min(1).max(400).optional(),
    reason: z.string().min(20).max(500),
    source: sourceSchema,
    raisedAt: isoDate,
  })
  .strict()

const fileSchema = z
  .object({
    checkedAt: isoDate,
    conditions: z.array(conditionSchema),
    figureFlags: z.array(figureFlagSchema),
  })
  .strict()

describe("the shipped travel-conditions file", () => {
  const file = allTravelConditions()

  it("matches the schema exactly, with no unknown fields", () => {
    const result = fileSchema.safeParse(file)
    // Print the actual failures — the agent reads this output when its own
    // PR goes red, and "Invalid input" alone tells it nothing.
    expect(result.success ? [] : result.error.issues).toEqual([])
  })

  it("gives every condition a unique id", () => {
    const ids = file.conditions.map((condition) => condition.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("never carries a date from the future", () => {
    const today = new Date().toISOString().slice(0, 10)
    expect(file.checkedAt <= today).toBe(true)
    for (const condition of file.conditions) {
      expect(condition.publishedAt <= today).toBe(true)
      expect(condition.verifiedAt <= today).toBe(true)
    }
  })

  it("re-confirms every condition it still publishes", () => {
    // A condition nobody has re-checked in a fortnight is not a current
    // condition, it is an old headline. The run that leaves it in the file is
    // asserting it is still true, so verifiedAt has to move with it.
    const checked = new Date(`${file.checkedAt}T00:00:00Z`).getTime()
    for (const condition of file.conditions) {
      const verified = new Date(`${condition.verifiedAt}T00:00:00Z`).getTime()
      const ageDays = (checked - verified) / 86_400_000
      expect(ageDays).toBeLessThanOrEqual(CONDITIONS_FRESH_DAYS)
    }
  })

  it("does not publish a condition that has already expired", () => {
    const today = new Date().toISOString().slice(0, 10)
    for (const condition of file.conditions) {
      if (condition.expiresAt) expect(condition.expiresAt >= today).toBe(true)
    }
  })

  it("flags figures without ever rewriting them", () => {
    // figureFlags describe a conflict for a human to settle. If one ever grows
    // a field that looks like an applied edit, that is the safety model
    // breaking rather than a feature arriving.
    for (const flag of file.figureFlags) {
      expect(Object.keys(flag)).not.toContain("newValue")
      expect(Object.keys(flag)).not.toContain("applied")
    }
  })
})

describe("conditionsFor", () => {
  it("returns only conditions for the destination asked about", () => {
    for (const destination of DESTINATIONS) {
      for (const visaType of VISA_TYPES) {
        for (const condition of conditionsFor(destination, visaType)) {
          expect(condition.destination).toBe(destination)
        }
      }
    }
  })

  it("respects a condition's visa-type scoping", () => {
    const student = conditionsFor("Canada", "Student Visa").map((c) => c.id)
    const visitor = conditionsFor("Canada", "Visitor Visa").map((c) => c.id)

    expect(student).toContain("canada-funds-six-month-lookback")
    expect(visitor).not.toContain("canada-funds-six-month-lookback")
  })

  it("puts action-required ahead of planned and informational", () => {
    const rank = { "action-required": 0, planned: 1, informational: 2 }
    for (const destination of DESTINATIONS) {
      for (const visaType of VISA_TYPES) {
        const severities = conditionsFor(destination, visaType).map((c) => rank[c.severity])
        expect([...severities].sort((a, b) => a - b)).toEqual(severities)
      }
    }
  })

  it("drops a condition once its expiry has passed", () => {
    const conditions = allTravelConditions().conditions
    const withExpiry = conditions.find((c) => c.expiresAt)
    if (!withExpiry?.expiresAt) return // nothing time-boxed today

    const afterExpiry = new Date(`${withExpiry.expiresAt}T00:00:00Z`)
    afterExpiry.setUTCDate(afterExpiry.getUTCDate() + 2)

    for (const visaType of VISA_TYPES) {
      const ids = conditionsFor(withExpiry.destination, visaType, afterExpiry).map((c) => c.id)
      expect(ids).not.toContain(withExpiry.id)
    }
  })
})

describe("figureFlagsFor", () => {
  it("only returns flags for the pair asked about", () => {
    for (const destination of DESTINATIONS) {
      for (const visaType of VISA_TYPES) {
        for (const flag of figureFlagsFor(destination, visaType)) {
          expect(flag.destination).toBe(destination)
          expect(flag.visaType).toBe(visaType)
        }
      }
    }
  })
})

describe("freshness", () => {
  it("reports the file's own check date", () => {
    expect(conditionsCheckedAt()).toBe(allTravelConditions().checkedAt)
  })

  it("goes stale once the agent stops running", () => {
    const checked = new Date(`${conditionsCheckedAt()}T00:00:00Z`)

    const justInside = new Date(checked)
    justInside.setUTCDate(justInside.getUTCDate() + CONDITIONS_FRESH_DAYS)
    expect(conditionsAreStale(justInside)).toBe(false)

    const wellPast = new Date(checked)
    wellPast.setUTCDate(wellPast.getUTCDate() + CONDITIONS_FRESH_DAYS + 1)
    expect(conditionsAreStale(wellPast)).toBe(true)
  })
})
