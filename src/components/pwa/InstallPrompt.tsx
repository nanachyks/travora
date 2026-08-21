import { useEffect, useState } from "react"
import { Download, Share, SquarePlus, X } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * The event Chromium fires when a site meets the install criteria. It is not
 * in TypeScript's DOM lib because it is not a standard, so it is declared
 * here rather than cast away with `any`.
 */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const DISMISSED_KEY = "travora_install_dismissed_at"

// Long enough that a decline is respected, short enough that someone who
// becomes a regular user is asked again.
const ASK_AGAIN_AFTER_DAYS = 30

// Not shown on arrival. Someone who has just landed has no reason to install
// yet, and an immediate prompt is the thing everyone dismisses reflexively.
const SHOW_AFTER_MS = 25_000

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // Safari's own non-standard flag, still the only reliable check on iOS.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIos() {
  const ua = window.navigator.userAgent
  // iPadOS 13+ reports itself as a Mac, so the touch-point count is what
  // separates an iPad from a desktop Safari.
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (/macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1)
  )
}

function recentlyDismissed() {
  const raw = window.localStorage.getItem(DISMISSED_KEY)
  if (!raw) return false

  const at = Number(raw)
  if (!Number.isFinite(at)) return false

  return Date.now() - at < ASK_AGAIN_AFTER_DAYS * 24 * 60 * 60 * 1000
}

/**
 * Invitation to install Travora to the home screen.
 *
 * Two different mechanisms, because the platforms genuinely differ. Chromium
 * fires `beforeinstallprompt`, which can be captured and replayed against a
 * button of our own. Safari fires nothing and exposes no install API at all,
 * so on iOS the only honest option is to show the user where the control is
 * in their own browser chrome.
 */
function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIosHint, setShowIosHint] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return

    function onBeforeInstallPrompt(event: Event) {
      // Suppress Chrome's own mini-infobar so ours is the only prompt.
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)

    // Nothing to clean up on install — the component unmounts with the tab —
    // but clearing the deferred event stops a stale prompt being replayed.
    function onInstalled() {
      setDeferred(null)
      setVisible(false)
    }

    window.addEventListener("appinstalled", onInstalled)

    const timer = window.setTimeout(() => {
      if (isIos()) setShowIosHint(true)
      setVisible(true)
    }, SHOW_AFTER_MS)

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onInstalled)
      window.clearTimeout(timer)
    }
  }, [])

  function dismiss() {
    window.localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    setVisible(false)
  }

  async function install() {
    if (!deferred) return

    await deferred.prompt()
    const { outcome } = await deferred.userChoice

    // The event is single-use; Chrome will fire a fresh one if the user
    // becomes eligible again.
    setDeferred(null)

    if (outcome === "dismissed") {
      dismiss()
      return
    }

    setVisible(false)
  }

  // Chromium before the event arrives has nothing to offer, and a
  // non-iOS browser that never fires it (Firefox, desktop Safari) should
  // show nothing at all rather than instructions that do not apply.
  const canPrompt = deferred !== null
  if (!visible || (!canPrompt && !showIosHint)) return null

  return (
    <div
      role="dialog"
      aria-labelledby="install-prompt-title"
      className="fixed inset-x-3 bottom-3 z-50 rounded-3xl border border-border bg-card p-5 shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:max-w-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary">
            <Download className="size-5 text-primary-foreground" aria-hidden="true" />
          </span>
          <p id="install-prompt-title" className="font-bold">
            Install Travora
          </p>
        </div>

        <Button variant="ghost" size="icon-sm" onClick={dismiss} aria-label="Not now">
          <X />
        </Button>
      </div>

      {showIosHint ? (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            Add Travora to your home screen so your applications are one tap away.
          </p>

          <ol className="mt-4 flex flex-col gap-2 text-sm">
            <li className="flex items-center gap-2">
              <Share className="size-4 shrink-0" aria-hidden="true" />
              Tap the Share button in Safari
            </li>
            <li className="flex items-center gap-2">
              <SquarePlus className="size-4 shrink-0" aria-hidden="true" />
              Choose <span className="font-semibold">Add to Home Screen</span>
            </li>
          </ol>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            Add Travora to your home screen so your applications are one tap away. It
            works like an app and takes no storage to speak of.
          </p>

          <div className="mt-4 flex gap-2">
            <Button onClick={install} className="flex-1">
              Install
            </Button>
            <Button variant="outline" onClick={dismiss}>
              Not now
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

export default InstallPrompt
