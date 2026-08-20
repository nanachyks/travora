import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/useAuth"
import PasswordField from "@/components/auth/PasswordField"
import { checkPassword } from "@/lib/password"
import { supabase } from "@/lib/supabaseClient"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

function ResetPassword() {
  useDocumentMeta({
    title: "Choose a new password",
  })

  const { updatePassword } = useAuth()
  const navigate = useNavigate()

  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    // Clicking the emailed reset link redirects here with the recovery
    // session already established by supabase-js. Give it a beat to parse
    // the URL before deciding whether we actually have a session.
    supabase.auth.getSession().then(({ data }) => {
      setReady(!!data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true)
      }
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const passwordCheck = checkPassword(password)

    if (!passwordCheck.valid) {
      setError(passwordCheck.error)
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }

    setSubmitting(true)
    const { error } = await updatePassword(password)
    setSubmitting(false)

    if (error) {
      setError(error)
      return
    }

    setDone(true)
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-24 bg-background px-6 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
          <h1 className="text-2xl font-bold">Password updated</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your password has been changed successfully.
          </p>
          <Button
            onClick={() => navigate("/dashboard")}
            className="mt-6 w-full font-semibold"
          >
            Go to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-24 bg-background px-6 text-center text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8">
          <h1 className="text-2xl font-bold">Invalid or expired link</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please request a new password reset link.
          </p>
          <Button
            onClick={() => navigate("/forgot-password")}
            className="mt-6 w-full font-semibold"
          >
            Request New Link
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center pt-24 bg-background px-6 text-foreground">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-8"
      >
        <h1 className="text-3xl font-bold">Set a new password</h1>

        <div className="mt-6 space-y-4">
          <PasswordField
            value={password}
            onChange={setPassword}
            label="New password"
          />

          <div>
            <label
              htmlFor="confirm-password"
              className="text-sm text-foreground/70"
            >
              Confirm password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className="input-style mt-2"
              placeholder="Re-enter password"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full font-semibold"
        >
          {submitting ? "Updating..." : "Update Password"}
        </Button>
      </form>
    </div>
  )
}

export default ResetPassword
