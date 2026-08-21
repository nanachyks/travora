import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import './index.css'
import { BrowserRouter } from 'react-router-dom'

import App from './App.tsx'
import { initSentry } from '@/lib/sentry'

initSentry()

// Registered in production only. In dev a service worker sits in front of
// Vite's module graph and serves stale modules after edits, which looks like
// HMR silently breaking.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    // Failure is non-fatal: the app works without it, only installability
    // and the offline shell are lost.
    navigator.serviceWorker.register("/sw.js").catch(() => undefined)
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sentry.ErrorBoundary
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white">
          <div>
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-white/60">
              We've been notified and are looking into it. Try reloading the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 cursor-pointer rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Reload
            </button>
          </div>
        </main>
      }
    >
      <App router={(children) => <BrowserRouter>{children}</BrowserRouter>} />
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
