import type { DestinationKey, VisaTypeKey } from "@/lib/visaRequirements"

import data from "@/data/travel-conditions.json"

/**
 * The live layer over the requirement table.
 *
 * `visaRequirements.ts` answers "what does this application need", which
 * changes rarely and is researched by hand. This answers "what is different
 * about applying right now" — a border system that went live, a fee that is
 * about to rise, a form of proof that stopped being accepted. That churns,
 * so it is written by the morning agent rather than by a person, and it
 * lives in JSON precisely so a machine edit shows up as a reviewable data
 * diff instead of a code change.
 *
 * Nothing here overrides the requirement table. A condition sits alongside
 * the checklist; when the agent believes the table itself has gone stale it
 * raises a `figureFlag` for a human to settle, and still does not edit it.
 */

/**
 * How much the reader has to care.
 *
 * - `action-required` — in force now and it changes what they must do.
 * - `planned`         — announced, dated, not yet in force. Budget for it.
 * - `informational`   — context or a correction, including "this does not
 *                       apply to you", which is worth saying when the thing
 *                       is being widely mis-sold.
 */
export type ConditionSeverity = "action-required" | "planned" | "informational"

export interface ConditionSource {
  name: string
  url: string
}

export interface TravelCondition {
  /** Stable slug. Reused across runs so an unchanged condition stays unchanged. */
  id: string
  destination: DestinationKey
  /** `"all"` rather than listing four keys, so adding a visa type cannot silently drop coverage. */
  visaTypes: "all" | VisaTypeKey[]
  severity: ConditionSeverity
  headline: string
  detail: string
  /** When the change takes or took effect, if the source gives a date. */
  effectiveFrom?: string
  /** When the source published it. Used to reject news that is merely old. */
  publishedAt: string
  /** Drop the condition on this date. For genuinely time-boxed notices. */
  expiresAt?: string
  source: ConditionSource
  /**
   * Whether the agent actually read the official source, or is relying on
   * reporting of it. Government sites block automated fetches often enough
   * that this is the normal case, not the exception — so it is recorded
   * rather than assumed, and shown to the reader.
   */
  primarySourceVerified: boolean
  /** Last morning run that re-confirmed this is still true. */
  verifiedAt: string
}

/**
 * The agent's way of saying "the requirement table looks wrong here".
 *
 * It is deliberately not a correction. Publishing a figure nobody checked is
 * the one thing this product cannot do, so the agent describes the conflict
 * and a person resolves it.
 */
export interface FigureFlag {
  destination: DestinationKey
  visaType: VisaTypeKey
  /** The field in the requirement profile that looks stale. */
  field: "minMonthlyIncomeUSD" | "minAvailableFundsUSD" | "documentChecklist" | "note"
  /** What the table says today. */
  currentValue: string
  /** What the source suggests it should be, where the source is explicit. */
  observedValue?: string
  reason: string
  source: ConditionSource
  raisedAt: string
}

export interface TravelConditionsFile {
  /** Date of the last completed agent run, whether or not anything changed. */
  checkedAt: string
  conditions: TravelCondition[]
  figureFlags: FigureFlag[]
}

// The compiler only sees JSON's widened types (`severity: string`), so the shape
// is asserted here and actually enforced in travelConditions.test.ts, which
// validates the shipped file against a schema on every run.
const TRAVEL_CONDITIONS = data as unknown as TravelConditionsFile

/**
 * How long a check stays worth advertising.
 *
 * If the agent stops running, the honest failure is to go quiet, not to keep
 * showing a stale date under a promise of daily checks.
 */
export const CONDITIONS_FRESH_DAYS = 14

const SEVERITY_RANK: Record<ConditionSeverity, number> = {
  "action-required": 0,
  planned: 1,
  informational: 2,
}

function isLive(condition: TravelCondition, now: Date): boolean {
  if (!condition.expiresAt) return true
  // Date-only strings parse as UTC midnight, so a condition expiring today
  // is still shown for the whole of that day.
  return new Date(`${condition.expiresAt}T23:59:59Z`).getTime() >= now.getTime()
}

function appliesTo(condition: TravelCondition, visaType: VisaTypeKey): boolean {
  return condition.visaTypes === "all" || condition.visaTypes.includes(visaType)
}

/**
 * Conditions for one destination + visa type, most urgent first.
 *
 * Ties break on `publishedAt` descending, so within a severity the newest
 * change leads.
 */
export function conditionsFor(
  destination: DestinationKey,
  visaType: VisaTypeKey,
  now: Date = new Date()
): TravelCondition[] {
  return TRAVEL_CONDITIONS.conditions
    .filter(
      (condition) =>
        condition.destination === destination &&
        appliesTo(condition, visaType) &&
        isLive(condition, now)
    )
    .sort(
      (a, b) =>
        SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
        b.publishedAt.localeCompare(a.publishedAt)
    )
}

/** Every live condition for a destination, across all four visa types. */
export function conditionsForDestination(
  destination: DestinationKey,
  now: Date = new Date()
): TravelCondition[] {
  return TRAVEL_CONDITIONS.conditions
    .filter((condition) => condition.destination === destination && isLive(condition, now))
    .sort(
      (a, b) =>
        SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
        b.publishedAt.localeCompare(a.publishedAt)
    )
}

export function figureFlagsFor(
  destination: DestinationKey,
  visaType: VisaTypeKey
): FigureFlag[] {
  return TRAVEL_CONDITIONS.figureFlags.filter(
    (flag) => flag.destination === destination && flag.visaType === visaType
  )
}

/** ISO date of the last agent run. */
export function conditionsCheckedAt(): string {
  return TRAVEL_CONDITIONS.checkedAt
}

/** True once the last run is old enough that we should stop advertising freshness. */
export function conditionsAreStale(now: Date = new Date()): boolean {
  const checked = new Date(`${TRAVEL_CONDITIONS.checkedAt}T00:00:00Z`).getTime()
  const ageDays = (now.getTime() - checked) / 86_400_000
  return ageDays > CONDITIONS_FRESH_DAYS
}

/** Everything, for tests and for the agent's own diffing. */
export function allTravelConditions(): TravelConditionsFile {
  return TRAVEL_CONDITIONS
}
