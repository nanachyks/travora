import * as Sentry from "@sentry/react"

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined

/**
 * Initializes error monitoring. No-ops if VITE_SENTRY_DSN isn't set (e.g.
 * local dev without a Sentry project configured yet), so this is always
 * safe to call.
 */
export function initSentry() {
  if (!dsn) return

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    // Conservative sampling: enough to catch real problems without
    // burning through the free tier's event quota.
    tracesSampleRate: 0.1,
  })
}
