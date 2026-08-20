import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/useAuth"
import { consumePendingApplication, saveApplication } from "@/lib/applications"
import PasswordField from "@/components/auth/PasswordField"
import { isWeakPasswordError } from "@/lib/password"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

function Login() {
  useDocumentMeta({
    title: "Log in",
  })

  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [weakPassword, setWeakPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string })?.from ?? "/dashboard"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setWeakPassword(false)
    setSubmitting(true)

    const { error } = await signIn(email, password)

    if (error) {
      setSubmitting(false)

      // Supabase signs the user in but flags accounts whose password is
      // below the current policy. Raising the policy doesn't lock anyone
      // out, so this explains the situation and offers the fix instead of
      // showing a raw API string.
      if (isWeakPasswordError(error)) {
        setWeakPassword(true)
        return
      }

      setError(error)
      return
    }

    const pending = consumePendingApplication()

    if (pending) {
      try {
        const applicationId = await saveApplication(pending)
        navigate(`/application/${applicationId}`, {
          replace: true,
          state: { score: pending.score, formData: pending.formData },
        })
        return
      } catch (saveError) {
        console.error("Failed to save pending application:", saveError)
      }
    }

    setSubmitting(false)
    navigate(redirectTo, { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center pt-24 bg-background px-6 text-foreground">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-8"
      >
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Log in to see your visa readiness dashboard.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-foreground/70">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-style mt-2"
              placeholder="you@example.com"
            />
          </div>

          <PasswordField
            value={password}
            onChange={setPassword}
            showRequirements={false}
            autoComplete="current-password"
          />
        </div>

        {error && (
          <p className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {weakPassword && (
          <div className="mt-4 rounded-2xl bg-score-warning/20 p-3 text-sm text-score-warning-foreground">
            <p className="font-medium">Your password no longer meets our requirements</p>
            <p className="mt-1">
              Travora has raised its password standards. Your account is
              still yours — reset your password to continue.
            </p>
            <Link
              to="/forgot-password"
              className="mt-2 inline-flex min-h-9 items-center font-medium underline"
            >
              Reset my password
            </Link>
          </div>
        )}

        <Button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full font-semibold"
        >
          {submitting ? "Logging in..." : "Log In"}
        </Button>

        <p className="mt-4 text-center text-sm">
          <Link to="/forgot-password" className="text-score-strong hover:underline">
            Forgot password?
          </Link>
        </p>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/register" className="text-score-strong hover:underline">
            Register
          </Link>
        </p>
      </form>
    </div>
  )
}

export default Login
