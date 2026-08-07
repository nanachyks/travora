import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { consumePendingApplication, saveApplication } from "@/lib/applications"

function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string })?.from ?? "/dashboard"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const { error } = await signIn(email, password)

    if (error) {
      setSubmitting(false)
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
        className="w-full max-w-md rounded-3xl border border-border bg-card p-8"
      >
        <h1 className="text-3xl font-black">Welcome back</h1>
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

          <div>
            <label className="text-sm text-foreground/70">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-style mt-2"
              placeholder="••••••••"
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
