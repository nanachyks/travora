/**
 * Service worker — deliberately minimal.
 *
 * Chrome will not offer to install a site without a service worker that has
 * a fetch handler, so one is required. But Travora holds passport scans,
 * bank statements, and readiness reports, and a service worker cache is
 * plain, unencrypted, origin-scoped storage that outlives sign-out and is
 * readable by anyone who gets the device. So this caches the public app
 * shell and nothing else — never a Supabase response, never an API reply,
 * never anything carrying an Authorization header.
 *
 * The rule below is allowlist-shaped on purpose: anything not explicitly
 * recognised as a public static asset is passed straight to the network and
 * never touched.
 */

const CACHE = "travora-shell-v1"

// Vite emits content-hashed filenames under /assets, so these are immutable
// and safe to serve from cache indefinitely.
const SHELL = ["/", "/index.html", "/icon-192.png", "/icon-512.png", "/favicon.svg"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      // A failed precache must not block activation; the fetch handler falls
      // back to the network anyway.
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

/** Public, non-sensitive, same-origin static assets — the only cacheable set. */
function isPublicAsset(url) {
  return (
    url.pathname.startsWith("/assets/") ||
    url.pathname === "/favicon.svg" ||
    url.pathname === "/icon-192.png" ||
    url.pathname === "/icon-512.png" ||
    url.pathname === "/apple-touch-icon.png" ||
    url.pathname === "/og-image.png" ||
    url.pathname === "/manifest.webmanifest"
  )
}

self.addEventListener("fetch", (event) => {
  const { request } = event

  // Only ever consider same-origin GETs. This alone excludes every Supabase
  // call — auth, database, storage, and edge functions all live on
  // *.supabase.co — along with Google Fonts and the OCR CDN.
  if (request.method !== "GET") return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Vercel's analytics endpoints must reach the network untouched.
  if (url.pathname.startsWith("/_vercel/")) return

  // Belt and braces: if a request carries credentials, it is not ours to cache.
  if (request.headers.has("Authorization")) return

  if (isPublicAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            if (response.ok && response.type === "basic") {
              const copy = response.clone()
              caches.open(CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          })
      )
    )
    return
  }

  // Navigations are network-first so a signed-in user never sees a stale
  // shell, with the cached shell only as an offline fallback. Nothing
  // user-specific lives in the HTML — the app fetches its data at runtime.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/index.html").then((hit) => hit ?? Response.error()))
    )
  }
})
