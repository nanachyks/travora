import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/useAuth"
import { getProfile, updateProfile } from "@/lib/profile"
import PasswordField from "@/components/auth/PasswordField"
import { checkPassword } from "@/lib/password"
import { supabase } from "@/lib/supabaseClient"
import {
  cancelSubscription,
  getFreeUsage,
  getSubscriptionStatus,
  getUnlockQuote,
  listUnlockedApplicationIds,
  openBillingPortal,
  startCheckout,
  UNLOCK_PRICE_GHS,
  type FreeUsage,
} from "@/lib/billing"
import { listApplications } from "@/lib/applications"
import { LockOpen } from "lucide-react"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

function Settings() {
  useDocumentMeta({
    title: "Settings",
  })

  const { user, updatePassword, signOut } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Billing
  const [billingLoading, setBillingLoading] = useState(true)
  const [isPro, setIsPro] = useState(false)
  const [subStatus, setSubStatus] = useState("free")
  const [billingActionLoading, setBillingActionLoading] = useState(false)
  const [billingError, setBillingError] = useState<string | null>(null)
  const [freeUsage, setFreeUsage] = useState<FreeUsage | null>(null)
  const [unlockPrice, setUnlockPrice] = useState(UNLOCK_PRICE_GHS)
  // Defaults to "live" so a failed quote never disguises a real charge.
  const [payMode, setPayMode] = useState<"test" | "live">("live")

  // Unlocks are per application, so Settings lists them rather than showing
  // a single account-wide upgrade button — there is no such thing here.
  const [applications, setApplications] = useState<
    { id: string; destination_country: string; visa_type: string | null }[]
  >([])
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set())
  const [unlockingId, setUnlockingId] = useState<string | null>(null)

  const checkoutResult = searchParams.get("checkout")
  const isPastDue = subStatus === "past_due"

  // Anyone on the retired GHS 130/month plan keeps it until it lapses; the
  // manage/cancel controls below only render for them.
  const hasLegacySubscription = isPro || isPastDue

  // Profile
  const [fullName, setFullName] = useState("")
  const [countryOfResidence, setCountryOfResidence] = useState("")
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  // Password
  const [newPassword, setNewPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  // Delete account
  const [deleteConfirmText, setDeleteConfirmText] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    getProfile()
      .then((profile) => {
        setFullName(profile.full_name ?? "")
        setCountryOfResidence(profile.country_of_residence ?? "")
      })
      .catch((err) => console.error("Failed to load profile:", err))
      .finally(() => setProfileLoading(false))
  }, [])

  useEffect(() => {
    Promise.all([
      getSubscriptionStatus()
        .then((sub) => {
          setIsPro(sub.isPro)
          setSubStatus(sub.status)
        })
        .catch((err) => console.error("Failed to load subscription:", err)),
      getFreeUsage()
        .then(setFreeUsage)
        .catch((err) => console.error("Failed to load usage:", err)),
      getUnlockQuote().then((quote) => {
        setUnlockPrice(quote.price)
        setPayMode(quote.mode)
      }),
      listApplications()
        .then((rows) => setApplications((rows ?? []) as typeof applications))
        .catch((err) => console.error("Failed to load applications:", err)),
      listUnlockedApplicationIds()
        .then(setUnlockedIds)
        .catch((err) => console.error("Failed to load unlocks:", err)),
    ]).finally(() => setBillingLoading(false))
  }, [checkoutResult])

  async function handleUnlockApplication(applicationId: string) {
    setBillingError(null)
    setUnlockingId(applicationId)

    try {
      await startCheckout(applicationId)
    } catch (err) {
      setUnlockingId(null)
      setBillingError(err instanceof Error ? err.message : "Couldn't start checkout.")
    }
  }

  async function handleManageBilling() {
    setBillingError(null)
    setBillingActionLoading(true)

    try {
      await openBillingPortal()
    } catch (err) {
      setBillingActionLoading(false)
      setBillingError(err instanceof Error ? err.message : "Couldn't open billing portal.")
    }
  }

  async function handleCancelSubscription() {
    if (!window.confirm("Cancel your Pro subscription? You'll keep Pro access until the end of the current billing period.")) {
      return
    }

    setBillingError(null)
    setBillingActionLoading(true)

    try {
      await cancelSubscription()
      setIsPro(false)
      setSubStatus("cancelled")
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Couldn't cancel subscription.")
    } finally {
      setBillingActionLoading(false)
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault()
    setProfileError(null)
    setProfileMessage(null)
    setProfileSaving(true)

    try {
      await updateProfile({ fullName, countryOfResidence })
      setProfileMessage("Profile updated.")
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Failed to update profile.")
    } finally {
      setProfileSaving(false)
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPasswordError(null)
    setPasswordMessage(null)

    const passwordCheck = checkPassword(newPassword)

    if (!passwordCheck.valid) {
      setPasswordError(passwordCheck.error)
      return
    }

    setPasswordSaving(true)
    const { error } = await updatePassword(newPassword)
    setPasswordSaving(false)

    if (error) {
      setPasswordError(error)
      return
    }

    setNewPassword("")
    setPasswordMessage("Password updated.")
  }

  async function handleDeleteAccount() {
    setDeleteError(null)
    setDeleting(true)

    try {
      const { error } = await supabase.functions.invoke("delete-account")

      if (error) throw error

      await signOut()
      navigate("/")
    } catch (err) {
      setDeleting(false)
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete account. Please try again."
      )
    }
  }

  return (
    <main className="min-h-screen bg-background px-6 py-20 text-foreground">
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="mt-2 text-muted-foreground">Manage your Travora account.</p>
        </div>

        {checkoutResult === "cancelled" && (
          <p className="rounded-2xl bg-score-warning/20 p-4 text-sm text-score-warning-foreground">
            Checkout was cancelled. Nothing was charged.
          </p>
        )}

        {/* Usage & billing */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Usage</h2>

          {billingLoading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading...</p>
          ) : (
            <>
              {/* Unlocks are bought per application, so there is no account
                  -wide plan to show — the meaningful number is how much free
                  allowance is left. */}
              {hasLegacySubscription ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  You are on the retired monthly plan, which still gives you
                  unlimited analyses. It stays active until you cancel — new
                  applications are unlocked individually instead.
                </p>
              ) : (
                <>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <span className="text-sm text-muted-foreground">
                      Free document analyses used
                    </span>
                    <span className="numeric text-sm font-semibold">
                      {freeUsage?.used ?? 0}/{freeUsage?.allowance ?? 10}
                    </span>
                  </div>

                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-border">
                    <div
                      className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                        (freeUsage?.remaining ?? 0) === 0
                          ? "bg-destructive"
                          : (freeUsage?.remaining ?? 0) <= 3
                            ? "bg-score-warning"
                            : "bg-score-strong"
                      }`}
                      style={{
                        width: `${
                          freeUsage
                            ? Math.min(100, (freeUsage.used / freeUsage.allowance) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <p className="mt-4 text-sm text-muted-foreground">
                    {freeUsage && freeUsage.remaining > 0
                      ? `${freeUsage.remaining} free ${
                          freeUsage.remaining === 1 ? "analysis" : "analyses"
                        } left. After that, unlock an application for GH₵${unlockPrice} to keep analysing it — a single payment, not a subscription.`
                      : `You've used your free analyses. Unlock an application for GH₵${unlockPrice} to continue — a single payment, not a subscription.`}
                  </p>

                  {payMode === "test" && (
                    <p className="mt-4 rounded-xl bg-score-warning/20 px-3 py-2 text-xs font-medium text-score-warning-foreground">
                      Paystack is in test mode — unlocking here will not charge
                      real money.
                    </p>
                  )}

                  <div className="mt-6 border-t border-border pt-5">
                    <h3 className="text-sm font-semibold">Your applications</h3>

                    {applications.length === 0 ? (
                      <div className="mt-3">
                        <p className="text-sm text-muted-foreground">
                          You have no applications yet. Run a readiness check
                          first — unlocks are bought per application.
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => navigate("/check")}
                          className="mt-3"
                        >
                          Run a check
                        </Button>
                      </div>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {applications.map((application) => {
                          const isUnlocked = unlockedIds.has(application.id)

                          return (
                            <li
                              key={application.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                  {application.destination_country}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {application.visa_type ?? "Visa"}
                                </p>
                              </div>

                              {isUnlocked ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                                  <LockOpen className="size-3.5" aria-hidden />
                                  Unlocked
                                </span>
                              ) : (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    handleUnlockApplication(application.id)
                                  }
                                  disabled={unlockingId !== null}
                                >
                                  {unlockingId === application.id
                                    ? "Redirecting..."
                                    : `Unlock — GH₵${unlockPrice}`}
                                </Button>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </>
              )}

              {isPastDue && (
                <p className="mt-4 rounded-2xl bg-score-warning/20 p-3 text-sm text-score-warning-foreground">
                  Your last payment didn't go through, so your monthly plan is
                  paused. Update your card to restore it — Paystack will retry
                  the charge automatically too.
                </p>
              )}

              {billingError && (
                <p className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                  {billingError}
                </p>
              )}

              {hasLegacySubscription && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button
                    onClick={handleManageBilling}
                    disabled={billingActionLoading}
                  >
                    {billingActionLoading
                      ? "Loading..."
                      : isPastDue
                        ? "Update Card"
                        : "Update Card Details"}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleCancelSubscription}
                    disabled={billingActionLoading}
                  >
                    Cancel Subscription
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Profile */}
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-2xl border border-border bg-card p-6"
        >
          <h2 className="text-xl font-semibold">Profile</h2>

          <div className="mt-4 space-y-4">
            <div>
              <label className="text-sm text-foreground/70">Email</label>
              <input
                type="email"
                value={user?.email ?? ""}
                disabled
                className="input-style mt-2 opacity-60"
              />
            </div>

            <div>
              <label className="text-sm text-foreground/70">Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={profileLoading}
                className="input-style mt-2"
              />
            </div>

            <div>
              <label className="text-sm text-foreground/70">Country of residence</label>
              <input
                type="text"
                value={countryOfResidence}
                onChange={(e) => setCountryOfResidence(e.target.value)}
                disabled={profileLoading}
                className="input-style mt-2"
                placeholder="e.g. Ghana"
              />
            </div>
          </div>

          {profileError && (
            <p className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p className="mt-4 rounded-2xl bg-accent p-3 text-sm text-score-strong-foreground">
              {profileMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={profileLoading || profileSaving}
            className="mt-6"
          >
            {profileSaving ? "Saving..." : "Save Profile"}
          </Button>
        </form>

        {/* Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="rounded-2xl border border-border bg-card p-6"
        >
          <h2 className="text-xl font-semibold">Change Password</h2>

          <div className="mt-4">
            <PasswordField
              value={newPassword}
              onChange={setNewPassword}
              label="New password"
              required={false}
            />
          </div>

          {passwordError && (
            <p className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className="mt-4 rounded-2xl bg-accent p-3 text-sm text-score-strong-foreground">
              {passwordMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={passwordSaving}
            className="mt-6"
          >
            {passwordSaving ? "Updating..." : "Update Password"}
          </Button>
        </form>

        {/* Danger zone */}
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
          <h2 className="text-xl font-semibold text-destructive">Delete Account</h2>

          <p className="mt-2 text-sm text-muted-foreground">
            This permanently deletes your account and every application, document, and score
            associated with it. This cannot be undone.
          </p>

          <label className="mt-4 block text-sm text-foreground/70">
            Type DELETE to confirm
          </label>

          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            className="input-style mt-2"
          />

          {deleteError && (
            <p className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
              {deleteError}
            </p>
          )}

          <Button
            onClick={handleDeleteAccount}
            disabled={deleteConfirmText !== "DELETE" || deleting}
            className="mt-4 bg-destructive text-white hover:bg-destructive/90"
          >
            {deleting ? "Deleting..." : "Permanently Delete My Account"}
          </Button>
        </div>
      </div>
    </main>
  )
}

export default Settings
