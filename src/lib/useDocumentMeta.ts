import { useEffect } from "react"

const SITE_NAME = "Travora"
const ORIGIN = "https://www.travora-visa.com"

const hasDocument = typeof document !== "undefined"

// Captured once at module load, before any page can override them. Without
// this, a page supplying no description would inherit whatever the
// previously visited route set rather than the site-level copy.
const DEFAULT_TITLE = hasDocument ? document.title : ""
const DEFAULT_DESCRIPTION = hasDocument
  ? (document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "")
  : ""

function setMetaContent(name: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)

  if (!tag) {
    tag = document.createElement("meta")
    tag.setAttribute("name", name)
    document.head.appendChild(tag)
  }

  tag.setAttribute("content", content)
}

function setCanonical(path: string | undefined) {
  let tag = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')

  // No canonical is very different from a wrong one. A page that doesn't
  // declare a path gets the tag removed rather than keeping the previous
  // route's, which would tell Google this page duplicates that one.
  if (!path) {
    tag?.remove()
    return
  }

  if (!tag) {
    tag = document.createElement("link")
    tag.setAttribute("rel", "canonical")
    document.head.appendChild(tag)
  }

  tag.setAttribute("href", ORIGIN + path)
}

type DocumentMeta = {
  /**
   * Page name only — " — Travora" is appended. Omit on the home page so the
   * fuller title from index.html stands.
   */
  title?: string
  description?: string
  /**
   * Root-relative path, e.g. "/privacy". Supply it only for pages meant to be
   * indexed; omitting it removes any canonical left by the previous route.
   */
  canonicalPath?: string
}

/**
 * Per-route document metadata.
 *
 * Worth being clear about its reach: this runs in the browser, so it only
 * helps crawlers that execute JavaScript. Google and Bing render pages and
 * will see these values. The social scrapers behind link previews
 * (Facebook, WhatsApp, LinkedIn, X) do not run scripts — they read the raw
 * HTML — so they keep showing the site-level Open Graph tags from index.html
 * on every route. Per-route cards would need prerendering or SSR.
 */
export function useDocumentMeta({ title, description, canonicalPath }: DocumentMeta) {
  useEffect(() => {
    if (!hasDocument) return

    document.title = title ? `${title} — ${SITE_NAME}` : DEFAULT_TITLE
    setMetaContent("description", description ?? DEFAULT_DESCRIPTION)
    setCanonical(canonicalPath)
  }, [title, description, canonicalPath])
}
