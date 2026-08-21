import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { StaticRouter } from "react-router-dom"

// Re-exported so scripts/prerender.mjs reads them through this bundle:
// Node cannot resolve Vite's @/ alias on its own, and going through the
// bundle also guarantees the script and the renderer share one module.
export { metaForPath, prerenderPaths } from "@/lib/routeMeta"

import App from "./App.tsx"
import "./index.css"

/**
 * Build-time render used by scripts/prerender.mjs.
 *
 * Only the markup is produced here. The document's title, description and
 * canonical are injected by the prerender script instead, because
 * useDocumentMeta sets them from an effect and effects do not run during
 * renderToString — so they would silently be missing from the very HTML that
 * exists to be read by crawlers.
 *
 * No hydration is attempted on the client. This is prerendering for
 * crawlers, not server-side rendering for users: the browser bundle mounts
 * normally and replaces this markup, which keeps the runtime behaviour
 * identical to before.
 */
export function render(url: string): string {
  return renderToString(
    <StrictMode>
      <App router={(children) => <StaticRouter location={url}>{children}</StaticRouter>} />
    </StrictMode>
  )
}
