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
      className="scroll-mt-24 border-t border-white/10 bg-black px-6 py-24 text-white"
    >
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="text-3xl font-bold md:text-4xl">Pricing</h2>

        <p className="mt-3 text-white/60">
          Start free. Upgrade to Pro whenever you want unlimited AI analysis.
        </p>

        <div className="mt-10 grid gap-6 text-left md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">Free</h3>
              <span className="text-2xl font-bold text-white">$0</span>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-white/70">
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

          <div className="rounded-2xl border border-blue-500/40 bg-blue-500/5 p-8">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">Pro</h3>
              <span className="text-2xl font-bold text-blue-400">GH₵130/mo</span>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-white/70">
              <li>✓ Everything in Free</li>
              <li>✓ Unlimited AI document analyses</li>
              <li>✓ Priority processing</li>
            </ul>

            <Button
              size="lg"
              disabled={upgrading}
              onClick={handleUpgrade}
              className="mt-8 w-full bg-blue-500 text-black hover:bg-blue-400"
            >
              {upgrading ? "Redirecting..." : "Upgrade to Pro"}
            </Button>

            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Pricing
