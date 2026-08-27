import { AlertTriangle, CalendarClock, Info } from "lucide-react"

import {
  conditionsAreStale,
  conditionsCheckedAt,
  conditionsFor,
  type ConditionSeverity,
  type TravelCondition,
} from "@/lib/travelConditions"
import type { DestinationKey, VisaTypeKey } from "@/lib/visaRequirements"

/**
 * What is different about applying right now.
 *
 * The checklist below this section is the standing answer and changes twice a
 * year. This is the part that moves: a border system that went live, a fee
 * with a date on it, a form of proof that stopped being accepted. It sits
 * above the checklist because someone who reads only the first screen should
 * still learn the thing that would have caught them out.
 *
 * Renders nothing when there is nothing to say. An empty "no current
 * conditions" panel trains people to skip the section on the day it matters.
 */

const SEVERITY_LABEL: Record<ConditionSeverity, string> = {
  "action-required": "Applies now",
  planned: "Coming",
  informational: "Good to know",
}

const SEVERITY_ICON = {
  "action-required": AlertTriangle,
  planned: CalendarClock,
  informational: Info,
} as const

/** "2026-04-10" -> "10 April 2026". Ghana reads dates day-first. */
function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}

function ConditionCard({ condition }: { condition: TravelCondition }) {
  const Icon = SEVERITY_ICON[condition.severity]
  const urgent = condition.severity === "action-required"

  return (
    <li
      className={
        urgent
          ? "rounded-2xl bg-score-warning/20 p-5 text-score-warning-foreground"
          : "rounded-2xl border border-border bg-card p-5"
      }
    >
      <div className="flex items-start gap-3">
        <Icon
          className={`mt-1 size-4 shrink-0 ${urgent ? "" : "text-muted-foreground"}`}
          aria-hidden="true"
        />

        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide uppercase opacity-70">
            {SEVERITY_LABEL[condition.severity]}
            {condition.effectiveFrom ? ` · from ${formatDate(condition.effectiveFrom)}` : ""}
          </p>

          <h3 className="mt-1 font-semibold">{condition.headline}</h3>

          <p className={`mt-2 text-sm ${urgent ? "" : "text-muted-foreground"}`}>
            {condition.detail}
          </p>

          <p className="mt-3 text-xs opacity-70">
            <a
              href={condition.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              {condition.source.name}
            </a>
            {/* Said plainly rather than hidden. Government sites block
                automated readers often enough that most entries are written
                from reporting of the source, and a reader deciding whether to
                act on this deserves to know which they are looking at. */}
            {condition.primarySourceVerified
              ? ""
              : " — summarised from reporting, not read from the official page"}
          </p>
        </div>
      </div>
    </li>
  )
}

export function TravelConditions({
  destination,
  visaType,
}: {
  destination: DestinationKey
  visaType: VisaTypeKey
}) {
  const conditions = conditionsFor(destination, visaType)

  if (conditions.length === 0) return null

  const stale = conditionsAreStale()

  return (
    <section className="mt-10" aria-labelledby="current-conditions">
      <h2 id="current-conditions" className="text-2xl font-semibold tracking-tight">
        What has changed recently
      </h2>

      <p className="mt-2 text-muted-foreground">
        {/* When the agent stops running, stop implying it is still running.
            A date with no claim attached is the honest version. */}
        {stale
          ? `Last checked ${formatDate(conditionsCheckedAt())}. Confirm anything here with the embassy before you rely on it.`
          : `Checked ${formatDate(conditionsCheckedAt())}. These sit alongside the requirements below, and do not replace them.`}
      </p>

      <ul className="mt-5 flex flex-col gap-3">
        {conditions.map((condition) => (
          <ConditionCard key={condition.id} condition={condition} />
        ))}
      </ul>
    </section>
  )
}

export default TravelConditions
