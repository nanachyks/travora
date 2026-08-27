import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowRight, FileText } from "lucide-react"

import { TravelConditions } from "@/components/visa/TravelConditions"
import { Button } from "@/components/ui/button"
import { useDocumentMeta } from "@/lib/useDocumentMeta"
import {
  DESTINATIONS,
  VISA_TYPES,
  destinationFromSlug,
  getVisaRequirementProfile,
  toSlug,
  visaTypeFromSlug,
} from "@/lib/visaRequirements"

/**
 * A page per destination + visa type, generated from the requirement table.
 *
 * These exist to be found. "UK student visa requirements" is what people
 * actually search, and the answer was already researched and sitting in
 * visaRequirements.ts where a search engine could never see it. Nothing here
 * is written by hand — add a destination and four more pages appear.
 *
 * Every page ends in the checker with this combination already selected, so
 * the page that answered the question also starts the product.
 */
function Requirements() {
  const navigate = useNavigate()
  const { destination: destinationSlug, visaType: visaTypeSlug } = useParams()

  const destination = destinationFromSlug(destinationSlug)
  const visaType = visaTypeFromSlug(visaTypeSlug)

  // An unknown pair is a bad URL, not an empty page. Send it to the index
  // rather than rendering a shell with nothing in it.
  const valid = !!destination && !!visaType

  useDocumentMeta({
    title: valid ? `${destination} ${visaType} requirements` : undefined,
    description: valid
      ? `What a ${destination} ${visaType.toLowerCase()} application needs: the document checklist Travora checks against, and the financial evidence that supports it.`
      : undefined,
    canonicalPath:
      valid && destination && visaType
        ? `/requirements/${toSlug(destination)}/${toSlug(visaType)}`
        : undefined,
  })

  if (!valid || !destination || !visaType) {
    return <Navigate to="/requirements" replace />
  }

  const profile = getVisaRequirementProfile(visaType, destination)

  return (
    <main className="min-h-screen bg-background px-6 py-20 text-foreground">
      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link to="/requirements" className="hover:text-foreground">
            Visa requirements
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{destination}</span>
        </nav>

        <h1 className="mt-3 text-4xl font-bold tracking-tight">
          {destination} {visaType} requirements
        </h1>

        <p className="mt-4 text-lg text-muted-foreground">
          {profile.note}
        </p>

        <TravelConditions destination={destination} visaType={visaType} />

        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            What you need to provide
          </h2>
          <p className="mt-2 text-muted-foreground">
            Travora checks an application against these {profile.documentChecklist.length}{" "}
            documents.
          </p>

          <ul className="mt-5 flex flex-col gap-3">
            {profile.documentChecklist.map((document) => (
              <li
                key={document}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{document}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight">Financial evidence</h2>
          <p className="mt-2 text-muted-foreground">
            Indicative planning guidance, not official thresholds. Figures are in US
            dollars so they compare across currencies; Travora converts whatever you
            report into the same terms.
          </p>

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5">
              <dt className="text-sm text-muted-foreground">Monthly income</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold">
                US${profile.minMonthlyIncomeUSD.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <dt className="text-sm text-muted-foreground">Available funds</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold">
                US${profile.minAvailableFundsUSD.toLocaleString()}
              </dd>
            </div>
          </dl>
        </section>

        <section className="mt-10 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">
            See where your application actually stands
          </h2>
          <p className="mt-2 text-muted-foreground">
            A checklist tells you what is required. It cannot tell you whether what you
            have is enough. Travora scores your profile and reads your documents against
            this list, then names the gaps.
          </p>

          <Button
            className="mt-5"
            size="lg"
            onClick={() =>
              navigate("/check", {
                // The page that answered the question starts the check, with
                // this combination already chosen.
                state: { prefill: { destination, visaType } },
              })
            }
          >
            Check a {visaType.toLowerCase()} application
            <ArrowRight />
          </Button>

          <p className="mt-4 text-sm text-muted-foreground">
            Travora measures readiness. It does not predict whether a visa will be
            approved, and no tool honestly can.
          </p>
        </section>

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="text-lg font-semibold tracking-tight">
            Other {destination} visas
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {VISA_TYPES.filter((item) => item !== visaType).map((item) => (
              <Link
                key={item}
                to={`/requirements/${toSlug(destination)}/${toSlug(item)}`}
                className="rounded-3xl border border-border bg-card px-4 py-2 text-sm hover:bg-secondary"
              >
                {item}
              </Link>
            ))}
          </div>

          <h2 className="mt-8 text-lg font-semibold tracking-tight">
            The same visa elsewhere
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {DESTINATIONS.filter((item) => item !== destination).map((item) => (
              <Link
                key={item}
                to={`/requirements/${toSlug(item)}/${toSlug(visaType)}`}
                className="rounded-3xl border border-border bg-card px-4 py-2 text-sm hover:bg-secondary"
              >
                {item}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

/** The index — every pair Travora covers, grouped by destination. */
export function RequirementsIndex() {
  useDocumentMeta({
    title: "Visa requirements",
    description:
      "Document checklists and financial evidence for visitor, student, business, and work visas across the destinations Travora covers.",
    canonicalPath: "/requirements",
  })

  return (
    <main className="min-h-screen bg-background px-6 py-20 text-foreground">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight">Visa requirements</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          What each application needs, and the financial evidence that supports it.
          Every list here is the one Travora checks your documents against.
        </p>

        {/* Every pair is rendered, not hidden behind a tab or an accordion.
            These pages are prerendered to be found, and a link that only
            appears after a click is not in the static HTML a crawler reads. */}
        <div className="mt-10 flex flex-col gap-10">
          {DESTINATIONS.map((destination) => (
            <section key={destination}>
              <h2 className="text-xl font-semibold tracking-tight">{destination}</h2>

              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {VISA_TYPES.map((visaType) => {
                  const profile = getVisaRequirementProfile(visaType, destination)
                  return (
                    <li key={visaType}>
                      <Link
                        to={`/requirements/${toSlug(destination)}/${toSlug(visaType)}`}
                        className="flex h-full items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-secondary"
                      >
                        <span className="font-medium">{visaType}</span>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {profile.documentChecklist.length} docs
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>

      </div>
    </main>
  )
}

export default Requirements
