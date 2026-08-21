import {
  allRequirementPairs,
  destinationFromSlug,
  getVisaRequirementProfile,
  toSlug,
  visaTypeFromSlug,
} from "@/lib/visaRequirements"

/**
 * The one definition of what each public page is called and says.
 *
 * Two things read this: the page components at runtime, and the prerender
 * script at build time. If they each held their own copy, a crawler would
 * eventually be served different metadata than a user sees — the exact drift
 * this file exists to prevent.
 *
 * Only pages robots.txt allows appear here. Auth flows, dashboards and
 * transient result views are deliberately absent.
 */

export type RouteMeta = {
  /** Page name; " — Travora" is appended. Omit for the home page. */
  title?: string
  description: string
  canonicalPath: string
}

const SITE_DESCRIPTION =
  "Travora checks how complete and well-supported your visa application is before you apply — an AI readiness score, document analysis, and the gaps to close."

const STATIC_META: Record<string, RouteMeta> = {
  "/": {
    description: SITE_DESCRIPTION,
    canonicalPath: "/",
  },
  "/check": {
    title: "Visa readiness check",
    description:
      "Answer a few questions about your destination, visa type, employment, and finances to get a Travora readiness score.",
    canonicalPath: "/check",
  },
  "/documents": {
    title: "Document review",
    description:
      "Upload your passport, bank statements, and supporting letters. Travora reads the document content, not just the file name.",
    canonicalPath: "/documents",
  },
  "/requirements": {
    title: "Visa requirements",
    description:
      "Document checklists and financial evidence for visitor, student, business, and work visas across the destinations Travora covers.",
    canonicalPath: "/requirements",
  },
  "/privacy": {
    title: "Privacy policy",
    description:
      "How Travora collects, stores, and handles your personal data and uploaded documents.",
    canonicalPath: "/privacy",
  },
  "/terms": {
    title: "Terms of service",
    description: "The terms that apply when you use Travora.",
    canonicalPath: "/terms",
  },
}

export function requirementMeta(destination: string, visaType: string): RouteMeta {
  const profile = getVisaRequirementProfile(visaType, destination)

  return {
    title: `${destination} ${visaType} requirements`,
    // Leads with the document count because that is the concrete thing a
    // search result can promise, and it differs per page.
    description: `The ${profile.documentChecklist.length} documents a ${destination} ${visaType.toLowerCase()} application needs, and the financial evidence that supports them.`,
    canonicalPath: `/requirements/${toSlug(destination)}/${toSlug(visaType)}`,
  }
}

/** Meta for a path, or undefined if it is not a public page. */
export function metaForPath(path: string): RouteMeta | undefined {
  const clean = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path

  if (STATIC_META[clean]) return STATIC_META[clean]

  const match = clean.match(/^\/requirements\/([^/]+)\/([^/]+)$/)
  if (!match) return undefined

  const destination = destinationFromSlug(match[1])
  const visaType = visaTypeFromSlug(match[2])
  if (!destination || !visaType) return undefined

  return requirementMeta(destination, visaType)
}

/**
 * Every path worth prerendering, in sitemap order. The sitemap generator and
 * the prerender script both read this, so a page cannot be listed for
 * crawlers without also being built for them.
 */
export function prerenderPaths(): string[] {
  return [
    ...Object.keys(STATIC_META),
    ...allRequirementPairs().map(
      ({ destination, visaType }) =>
        `/requirements/${toSlug(destination)}/${toSlug(visaType)}`
    ),
  ]
}
