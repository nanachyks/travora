import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { supabase } from "@/lib/supabaseClient"

function ResetPassword() {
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

    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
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
      <div className="flex min-h-screen items-center justify-center pt-24 bg-black px-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-xl">
          <h1 className="text-2xl font-bold">Password updated</h1>
          <p className="mt-2 text-sm text-white/60">
            Your password has been changed successfully.
          </p>
          <Button
            onClick={() => navigate("/dashboard")}
            className="mt-6 w-full bg-blue-500 font-semibold text-black hover:bg-blue-400"
          >
            Go to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-24 bg-black px-6 text-center text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
          <h1 className="text-2xl font-bold">Invalid or expired link</h1>
          <p className="mt-2 text-sm text-white/60">
            Please request a new password reset link.
          </p>
          <Button
            onClick={() => navigate("/forgot-password")}
            className="mt-6 w-full bg-blue-500 font-semibold text-black hover:bg-blue-400"
          >
            Request New Link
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
        <h1 className="text-3xl font-bold">Set a new password</h1>

        <div className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-white/70">New password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-style mt-2"
              placeholder="At least 6 characters"
            />
          </div>

          <div>
            <label className="text-sm text-white/70">Confirm password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-style mt-2"
              placeholder="Re-enter password"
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
          {submitting ? "Updating..." : "Update Password"}
        </Button>
      </form>
    </div>
  )
}

export default ResetPassword
