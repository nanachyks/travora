import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { startCheckout } from "@/lib/billing"

function Pricing() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [upgrading, setUpgrading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleUpgrade() {
    if (!user) {
      navigate("/register")
      return
    }

    setError(null)
    setUpgrading(true)

    try {
      await startCheckout()
    } catch (err) {
      setUpgrading(false)
      setError(err instanceof Error ? err.message : "Couldn't start checkout.")
    }
  }

  return (
    <section
      id="pricing"
      className="scroll-mt-24 border-t border-border bg-card px-6 py-16 text-foreground sm:py-24"
    >
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="text-3xl font-black md:text-4xl">Pricing</h2>

        <p className="mt-3 text-muted-foreground">
          Start free. Upgrade to Pro whenever you want unlimited AI analysis.
        </p>

        <div className="mt-10 grid gap-6 text-left sm:grid-cols-2">
          <div className="rounded-3xl border border-border bg-background p-8">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">Free</h3>
              <span className="text-2xl font-black">$0</span>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              <li>✓ Unlimited visa readiness checks</li>
              <li>✓ Up to 30 AI document analyses / day</li>
              <li>✓ Application history &amp; dashboard</li>
            </ul>

            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate(user ? "/dashboard" : "/register")}
              className="mt-8 w-full"
            >
              {user ? "Go to Dashboard" : "Get Started Free"}
            </Button>
          </div>

          {/* Polarity-flipped featured tier: ink surface with lime-green accent text */}
          <div className="rounded-3xl bg-foreground p-8 text-background">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold text-background">Pro</h3>
              <span className="text-2xl font-black text-primary">GH₵130/mo</span>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-background/70">
              <li>✓ Everything in Free</li>
              <li>✓ Unlimited AI document analyses</li>
              <li>✓ Priority processing</li>
            </ul>

            <Button
              size="lg"
              disabled={upgrading}
              onClick={handleUpgrade}
              className="mt-8 w-full"
            >
              {upgrading ? "Redirecting..." : "Upgrade to Pro"}
            </Button>

            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Pricing
