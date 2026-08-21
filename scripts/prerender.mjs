/**
 * Renders every public route to real HTML at build time.
 *
 * Travora is a client-rendered SPA, so the HTML a crawler receives is an
 * empty root div. Google executes JavaScript and would eventually see the
 * content, but Bing and every social scraper would not — and the requirement
 * pages exist specifically to be found. This writes each route as a static
 * file with its markup, title, description and canonical already in place.
 *
 * The browser bundle still mounts normally and replaces this markup, so
 * runtime behaviour is unchanged. This is prerendering for crawlers, not
 * server-side rendering for users.
 *
 * Runs after `vite build` and after the SSR bundle is built.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

const ORIGIN = "https://www.travora-visa.com"
const SITE_NAME = "Travora"

const { render, metaForPath, prerenderPaths } = await import("../dist-ssr/entry-server.js")

const template = readFileSync("dist/index.html", "utf8")

/** Escape for use inside an HTML attribute. */
function attr(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/**
 * Swap the document-level tags for this route's own.
 *
 * The template already carries the site-wide title, description and Open
 * Graph block, so these are replacements rather than insertions — leaving
 * both would give crawlers two titles and let them pick.
 */
function applyMeta(html, meta) {
  const title = meta.title ? `${meta.title} — ${SITE_NAME}` : null
  const canonical = ORIGIN + meta.canonicalPath

  let out = html

  if (title) {
    out = out.replace(/<title>[^<]*<\/title>/, `<title>${attr(title)}</title>`)
    out = out.replace(
      /(<meta property="og:title" content=")[^"]*(")/,
      `$1${attr(title)}$2`
    )
    out = out.replace(
      /(<meta name="twitter:title" content=")[^"]*(")/,
      `$1${attr(title)}$2`
    )
  }

  // The description appears three times in the template — plain, og, twitter.
  // All three are replaced so they cannot disagree.
  out = out.replace(
    /(<meta\s+name="description"\s+content=")[^"]*(")/,
    `$1${attr(meta.description)}$2`
  )
  out = out.replace(
    /(<meta\s+property="og:description"\s+content=")[^"]*(")/,
    `$1${attr(meta.description)}$2`
  )
  out = out.replace(
    /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/,
    `$1${attr(meta.description)}$2`
  )

  out = out.replace(
    /(<meta property="og:url" content=")[^"]*(")/,
    `$1${attr(canonical)}$2`
  )

  // The template has no canonical — deliberately, because a single static one
  // would claim every route is the homepage. Each prerendered page gets its
  // own, which is the whole reason that omission was safe.
  out = out.replace(
    "</head>",
    `  <link rel="canonical" href="${attr(canonical)}" />\n  </head>`
  )

  return out
}

let written = 0
const failures = []

for (const path of prerenderPaths()) {
  const meta = metaForPath(path)

  if (!meta) {
    failures.push(`${path} — no metadata; refusing to prerender a page with none`)
    continue
  }

  let markup
  try {
    markup = render(path)
  } catch (error) {
    failures.push(`${path} — render failed: ${error.message}`)
    continue
  }

  // A route that renders nothing is a bug, not an empty page. Better to fail
  // the build than publish a blank file that looks fine to a crawler.
  if (!markup || markup.length < 200) {
    failures.push(`${path} — rendered only ${markup?.length ?? 0} characters`)
    continue
  }

  const html = applyMeta(
    template.replace('<div id="root"></div>', `<div id="root">${markup}</div>`),
    meta
  )

  const file = path === "/" ? "dist/index.html" : join("dist", path, "index.html")
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  written++
}

if (failures.length > 0) {
  console.error("prerender failed:")
  for (const f of failures) console.error("  " + f)
  process.exit(1)
}

console.log(`prerender: ${written} routes written as static HTML`)
