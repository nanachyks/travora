import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ShieldCheck, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DESTINATIONS,
  getVisaRequirementProfile,
  type DestinationKey,
} from "@/lib/visaRequirements"

/**
 * Example scenario driving the hero card.
 *
 * These are fixed, deliberately imperfect stand-in figures for an
 * illustrative applicant — not a computed result and not the visitor's own
 * data. The shortfall is derived from the destination's real threshold so
 * the number always agrees with the requirement data, but the card is
 * labelled as an example throughout so it can never read as a real score.
 */
const EXAMPLE_SCORE = 72
const EXAMPLE_FUNDS_USD = 2_400
const USD_TO_GHS = 14.5

function Hero() {
  const navigate = useNavigate()
  const [destination, setDestination] = useState<DestinationKey>("Canada")

  const profile = useMemo(
    () => getVisaRequirementProfile("Student Visa", destination),
    [destination]
  )

  // Shortfall against this destination's real student-visa threshold,
  // shown in cedis because that is the primary market.
  const shortfallGhs = useMemo(() => {
    const gap = profile.minAvailableFundsUSD - EXAMPLE_FUNDS_USD
    if (gap <= 0) return null

    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
      maximumFractionDigits: 0,
    }).format(gap * USD_TO_GHS)
  }, [profile.minAvailableFundsUSD])

  // The second outstanding item is drawn from the destination's own
  // checklist, so it is never a document that destination doesn't ask for.
  const secondGap = useMemo(() => {
    const preferred = profile.documentChecklist.find((document) =>
      /acceptance|admission|offer|enrol/i.test(document)
    )
    return preferred ?? profile.documentChecklist[1] ?? "Bank Statement"
  }, [profile.documentChecklist])

  return (
    <section className="relative flex min-h-[100dvh] items-center overflow-hidden bg-background px-6 pt-24 pb-16">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">

        {/* Copy column */}
        <div className="animate-rise">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            AI-assisted visa readiness
          </p>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Know where your
            <span className="block">application stands</span>
            <span className="block">before you apply</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Travora reads your documents, checks them against what your
            destination actually requires, and shows you exactly what is
            missing — while there is still time to fix it.
          </p>

          <div className="mt-9">
            <Button size="lg" onClick={() => navigate("/check")}>
              Check my readiness
            </Button>
          </div>

          <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            Free to start. Your documents stay private to your account.
          </p>
        </div>

        {/* Example readiness card */}
        <div className="animate-rise [animation-delay:120ms]">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_24px_50px_-20px_rgba(14,15,12,0.18)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Example readiness
                </p>

                <label htmlFor="hero-destination" className="sr-only">
                  Preview a destination
                </label>

                <select
                  id="hero-destination"
                  value={destination}
                  onChange={(event) =>
                    setDestination(event.target.value as DestinationKey)
                  }
                  className="input-style mt-2 font-semibold"
                >
                  {DESTINATIONS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>

                <p className="mt-2 text-sm text-muted-foreground">
                  Student visa
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                Needs work
              </span>
            </div>

            <div className="mt-6">
              <div className="flex items-baseline gap-2">
                <span className="numeric text-5xl font-bold text-score-medium">
                  {EXAMPLE_SCORE}
                </span>
                <span className="numeric text-lg text-muted-foreground">/100</span>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-score-warning transition-[width] duration-700 ease-out"
                  style={{ width: `${EXAMPLE_SCORE}%` }}
                />
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                Measures how complete and well-supported an application is —
                not whether the embassy will approve it.
              </p>
            </div>

            <div
              key={destination}
              className="animate-rise mt-6 space-y-3 border-t border-border pt-6"
            >
              <p className="text-sm font-semibold">Still outstanding</p>

              {shortfallGhs && (
                <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <TriangleAlert
                    className="mt-0.5 size-4 shrink-0 text-score-medium"
                    aria-hidden
                  />
                  <span>
                    Proof of funds is{" "}
                    <span className="numeric font-medium text-foreground">
                      {shortfallGhs}
                    </span>{" "}
                    below the threshold for this visa
                  </span>
                </div>
              )}

              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0 text-score-medium"
                  aria-hidden
                />
                <span>No {secondGap.toLowerCase()} detected in your uploads</span>
              </div>

              <p className="pt-1 text-xs text-muted-foreground/80">
                Illustrative example, not a real assessment.
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}

export default Hero
