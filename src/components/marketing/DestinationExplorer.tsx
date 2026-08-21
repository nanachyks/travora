import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowRight, Check, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DESTINATIONS,
  VISA_TYPES,
  getVisaRequirementProfile,
  toSlug,
  type DestinationKey,
  type VisaTypeKey,
} from "@/lib/visaRequirements"

/**
 * Surfaces the requirement data Travora already holds, before signup.
 *
 * Everything here is read live from visaRequirements.ts, so the page can
 * never drift out of sync with what the product actually checks — and
 * there is no second copy of the content to maintain.
 */
function DestinationExplorer() {
  const navigate = useNavigate()
  const [destination, setDestination] = useState<DestinationKey>("United Kingdom")
  const [visaType, setVisaType] = useState<VisaTypeKey>("Student Visa")

  const profile = useMemo(
    () => getVisaRequirementProfile(visaType, destination),
    [visaType, destination]
  )

  const fundsLabel = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(profile.minAvailableFundsUSD),
    [profile.minAvailableFundsUSD]
  )

  return (
    <section
      id="requirements"
      className="scroll-mt-24 border-t border-border bg-background px-6 py-16 text-foreground sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            What your destination actually asks for
          </h2>

          <p className="mt-3 text-muted-foreground">
            The same checklists and financial thresholds Travora scores your
            application against. No sign-up needed to read them.
          </p>
        </div>

        {/* Controls */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="explorer-destination"
              className="text-sm font-medium text-muted-foreground"
            >
              Destination
            </label>
            <select
              id="explorer-destination"
              value={destination}
              onChange={(event) =>
                setDestination(event.target.value as DestinationKey)
              }
              className="input-style mt-2"
            >
              {DESTINATIONS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="explorer-visa-type"
              className="text-sm font-medium text-muted-foreground"
            >
              Visa type
            </label>
            <select
              id="explorer-visa-type"
              value={visaType}
              onChange={(event) => setVisaType(event.target.value as VisaTypeKey)}
              className="input-style mt-2"
            >
              {VISA_TYPES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Result — keyed so it re-runs its entrance on every change */}
        <div
          key={`${destination}-${visaType}`}
          className="animate-rise mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]"
        >
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h3 className="text-sm font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Documents checked
            </h3>

            <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {profile.documentChecklist.map((document) => (
                <li key={document} className="flex items-start gap-2.5 text-sm">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-score-strong"
                    aria-hidden
                  />
                  <span>{document}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h3 className="text-sm font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Funds guideline
              </h3>

              <p className="numeric mt-4 text-3xl font-bold">{fundsLabel}</p>

              <p className="mt-2 text-sm text-muted-foreground">
                Indicative available funds. Travora converts your own currency
                and compares against this.
              </p>
            </div>

            <div className="rounded-2xl bg-secondary p-6 sm:p-8">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Info className="size-4 shrink-0" aria-hidden />
                Worth knowing
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {profile.note}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <Button size="lg" onClick={() => navigate("/check")}>
            Check my readiness
          </Button>

          {/* The explorer is a teaser; the requirement page is what search
              engines find. Linking them keeps those pages reachable from the
              home page rather than only from the sitemap. */}
          <Link
            to={"/requirements/" + toSlug(destination) + "/" + toSlug(visaType)}
            className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
          >
            Full {visaType.toLowerCase()} requirements
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </Link>

          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            Figures are illustrative planning guidance, not legal advice.
            Requirements vary by embassy and change over time — always confirm
            with the relevant consulate before applying.
          </p>
        </div>
      </div>
    </section>
  )
}

export default DestinationExplorer
