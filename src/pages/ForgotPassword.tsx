import { useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/useAuth"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

function ForgotPassword() {
  useDocumentMeta({
    title: "Reset your password",
  })

  const { resetPassword } = useAuth()

  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const { error } = await resetPassword(email)

    setSubmitting(false)

    if (error) {
      setError(error)
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-24 bg-background px-6 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            If an account exists for {email}, we've sent a link to reset your password.
          </p>
          <Link to="/login">
            <Button className="mt-6 w-full font-semibold">
              Back to Login
            </Button>
          </Link>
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
        <h1 className="text-3xl font-bold">Reset your password</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your email and we'll send you a link to reset your password.
        </p>

        <div className="mt-6">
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
          {submitting ? "Sending..." : "Send Reset Link"}
        </Button>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/login" className="text-score-strong hover:underline">
            Back to Login
          </Link>
        </p>
      </form>
    </div>
  )
}

export default ForgotPassword
