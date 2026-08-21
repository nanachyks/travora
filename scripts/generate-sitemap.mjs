/**
 * Writes public/sitemap.xml from the requirement table.
 *
 * Hand-maintaining it guarantees drift: the requirement pages are generated
 * from DESTINATIONS x VISA_TYPES, so a hand-written sitemap silently falls
 * behind the first time a destination is added. This imports the same module
 * the pages do, so the two cannot disagree.
 *
 * Runs as part of `npm run build`. Node reads the TypeScript directly.
 */
import { writeFileSync } from "node:fs"

import { allRequirementPairs, toSlug } from "../src/lib/visaRequirements.ts"

const ORIGIN = "https://www.travora-visa.com"

// Only pages robots.txt allows. Auth flows, dashboards and transient result
// views are deliberately absent — see public/robots.txt.
const STATIC_PAGES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/check", changefreq: "monthly", priority: "0.8" },
  { path: "/requirements", changefreq: "monthly", priority: "0.8" },
  { path: "/documents", changefreq: "monthly", priority: "0.6" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
]

const today = new Date().toISOString().slice(0, 10)

const requirementPages = allRequirementPairs().map(({ destination, visaType }) => ({
  path: `/requirements/${toSlug(destination)}/${toSlug(visaType)}`,
  changefreq: "monthly",
  priority: "0.7",
}))

const urls = [...STATIC_PAGES, ...requirementPages]
  .map(
    ({ path, changefreq, priority }) => `  <url>
    <loc>${ORIGIN}${path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
  )
  .join("\n")

// Namespace is sitemaps.org, plural. The singular form is a common typo and
// Search Console rejects the file outright rather than warning.
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`

writeFileSync("public/sitemap.xml", xml)
console.log(
  `sitemap: ${urls.split("<url>").length - 1} urls ` +
    `(${STATIC_PAGES.length} static, ${requirementPages.length} requirement pages)`
)
