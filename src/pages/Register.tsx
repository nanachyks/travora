import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { consumePendingApplication, saveApplication } from "@/lib/applications"

function Register() {
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
      return
    }

    setSubmitting(true)
    const { error } = await signUp(email, password, fullName)

    if (error) {
      setSubmitting(false)
      setError(error)
      return
    }

    // If the project has email confirmation disabled, signUp already
    // returns an active session — finish any pending visa check right away.
    const pending = consumePendingApplication()

    if (pending) {
      try {
        const applicationId = await saveApplication(pending)
        navigate(`/application/${applicationId}`, {
          state: { score: pending.score, formData: pending.formData },
        })
        return
      } catch {
        // No active session yet (email confirmation required) — fall
        // through to the "check your email" screen, Login will pick
        // the pending application back up.
        sessionStorage.setItem(
          "travora_pending_application",
          JSON.stringify(pending)
        )
      }
    }

    setSubmitting(false)
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-24 bg-black px-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-xl">
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="mt-2 text-sm text-white/60">
            We sent a confirmation link to {email}. Confirm your account, then log in.
          </p>
          <Button
            onClick={() => navigate("/login")}
            className="mt-6 w-full bg-blue-500 font-semibold text-black hover:bg-blue-400"
          >
            Go to Login
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center pt-24 bg-black px-6 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl"
      >
        <h1 className="text-3xl font-bold">Create your account</h1>
        <p className="mt-2 text-sm text-white/60">
          Start tracking your visa application readiness.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-white/70">Full name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-style mt-2"
              placeholder="Jane Doe"
            />
          </div>

          <div>
            <label className="text-sm text-white/70">Email</label>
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
            <label className="text-sm text-white/70">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-style mt-2"
              placeholder="At least 6 characters"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full bg-blue-500 font-semibold text-black hover:bg-blue-400"
        >
          {submitting ? "Creating account..." : "Register"}
        </Button>

        <p className="mt-6 text-center text-sm text-white/50">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-400 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  )
}

export default Register
