import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { getProfile, updateProfile } from "@/lib/profile"
import { supabase } from "@/lib/supabaseClient"
import {
  cancelSubscription,
  getSubscriptionStatus,
  openBillingPortal,
  startCheckout,
} from "@/lib/billing"

function Settings() {
  const { user, updatePassword, signOut } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Billing
  const [billingLoading, setBillingLoading] = useState(true)
  const [isPro, setIsPro] = useState(false)
  const [subStatus, setSubStatus] = useState("free")
  const [billingActionLoading, setBillingActionLoading] = useState(false)
  const [billingError, setBillingError] = useState<string | null>(null)
  const checkoutResult = searchParams.get("checkout")
  const isPastDue = subStatus === "past_due"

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
    getSubscriptionStatus()
      .then((sub) => {
        setIsPro(sub.isPro)
        setSubStatus(sub.status)
      })
      .catch((err) => console.error("Failed to load subscription:", err))
      .finally(() => setBillingLoading(false))
  }, [checkoutResult])

  async function handleUpgrade() {
    setBillingError(null)
    setBillingActionLoading(true)

    try {
      await startCheckout()
    } catch (err) {
      setBillingActionLoading(false)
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

    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.")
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
    <main className="min-h-screen bg-black px-6 py-20 text-white">
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="mt-2 text-white/60">Manage your Travora account.</p>
        </div>

        {checkoutResult === "success" && (
          <p className="rounded-lg bg-green-500/10 p-4 text-sm text-green-400">
            Payment received — it may take a few seconds to activate your Pro plan below.
          </p>
        )}

        {checkoutResult === "cancelled" && (
          <p className="rounded-lg bg-yellow-500/10 p-4 text-sm text-yellow-300">
            Checkout was cancelled. You're still on the Free plan.
          </p>
        )}

        {/* Billing */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-xl font-semibold">Billing</h2>

          {billingLoading ? (
            <p className="mt-3 text-sm text-white/50">Loading plan...</p>
          ) : (
            <>
              <p className="mt-3 text-sm text-white/70">
                Current plan:{" "}
                <span
                  className={`font-semibold ${
                    isPro ? "text-blue-400" : isPastDue ? "text-yellow-400" : "text-white"
                  }`}
                >
                  {isPro ? "Pro" : isPastDue ? "Past Due" : "Free"}
                </span>
              </p>

              {isPastDue && (
                <p className="mt-4 rounded-lg bg-yellow-500/10 p-3 text-sm text-yellow-300">
                  Your last payment didn't go through, so Pro access is paused. Update your card
                  to restore it — Paystack will automatically retry the charge too.
                </p>
              )}

              {billingError && (
                <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                  {billingError}
                </p>
              )}

              {isPro || isPastDue ? (
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button
                    onClick={handleManageBilling}
                    disabled={billingActionLoading}
                    className="bg-blue-500 font-semibold text-black hover:bg-blue-400"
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
              ) : (
                <Button
                  onClick={handleUpgrade}
                  disabled={billingActionLoading}
                  className="mt-4 bg-blue-500 font-semibold text-black hover:bg-blue-400"
                >
                  {billingActionLoading ? "Redirecting..." : "Upgrade to Pro — GH₵130/mo"}
                </Button>
              )}
            </>
          )}
        </div>

        {/* Profile */}
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <h2 className="text-xl font-semibold">Profile</h2>

          <div className="mt-4 space-y-4">
            <div>
              <label className="text-sm text-white/70">Email</label>
              <input
                type="email"
                value={user?.email ?? ""}
                disabled
                className="input-style mt-2 opacity-60"
              />
            </div>

            <div>
              <label className="text-sm text-white/70">Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={profileLoading}
                className="input-style mt-2"
              />
            </div>

            <div>
              <label className="text-sm text-white/70">Country of residence</label>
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
            <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p className="mt-4 rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
              {profileMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={profileLoading || profileSaving}
            className="mt-6 bg-blue-500 font-semibold text-black hover:bg-blue-400"
          >
            {profileSaving ? "Saving..." : "Save Profile"}
          </Button>
        </form>

        {/* Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <h2 className="text-xl font-semibold">Change Password</h2>

          <div className="mt-4">
            <label className="text-sm text-white/70">New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-style mt-2"
              placeholder="At least 6 characters"
            />
          </div>

          {passwordError && (
            <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className="mt-4 rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
              {passwordMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={passwordSaving}
            className="mt-6 bg-blue-500 font-semibold text-black hover:bg-blue-400"
          >
            {passwordSaving ? "Updating..." : "Update Password"}
          </Button>
        </form>

        {/* Danger zone */}
        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6">
          <h2 className="text-xl font-semibold text-red-400">Delete Account</h2>

          <p className="mt-2 text-sm text-white/60">
            This permanently deletes your account and every application, document, and score
            associated with it. This cannot be undone.
          </p>

          <label className="mt-4 block text-sm text-white/70">
            Type DELETE to confirm
          </label>

          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            className="input-style mt-2"
          />

          {deleteError && (
            <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {deleteError}
            </p>
          )}

          <Button
            onClick={handleDeleteAccount}
            disabled={deleteConfirmText !== "DELETE" || deleting}
            className="mt-4 bg-red-500 font-semibold text-white hover:bg-red-400"
          >
            {deleting ? "Deleting..." : "Permanently Delete My Account"}
          </Button>
        </div>
      </div>
    </main>
  )
}

export default Settings
