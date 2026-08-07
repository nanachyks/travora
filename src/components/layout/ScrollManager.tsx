import { useEffect } from "react"
import { useLocation } from "react-router-dom"

/**
 * Handles scrolling on navigation, which a single-page app has to do itself.
 *
 * Two jobs:
 *
 * 1. A link to "/#pricing" from another route mounts the home page and then
 *    needs to scroll to that section. The browser can't do this for us —
 *    by the time it looks for the fragment, React hasn't rendered it yet,
 *    so the scroll silently does nothing and the user lands at the top.
 *    We retry briefly to cover sections that mount a frame or two late.
 *
 * 2. Navigating between routes without a hash should start at the top.
 *    Otherwise you click through from a scrolled-down footer and arrive
 *    halfway down the next page.
 */
function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0 })
      return
    }

    const id = decodeURIComponent(hash.slice(1))
    let frame = 0
    let cancelled = false

    // Give the target up to ~600ms to appear. Sections normally mount on the
    // first frame; the extra attempts cover slower devices and any content
    // that shifts layout as fonts or images settle.
    const MAX_ATTEMPTS = 20

    function attempt() {
      if (cancelled) return

      const target = document.getElementById(id)

      if (target) {
        // scroll-mt-* on each section keeps the fixed navbar from covering
        // the heading, so a plain scrollIntoView lands correctly.
        target.scrollIntoView({ block: "start" })
        return
      }

      if (frame < MAX_ATTEMPTS) {
        frame += 1
        window.setTimeout(attempt, 30)
      }
    }

    attempt()

    return () => {
      cancelled = true
    }
  }, [pathname, hash])

  return null
}

export default ScrollManager
