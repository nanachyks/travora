import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { startCheckout } from "@/lib/billing"

/** Tick rows use a lucide glyph rather than a bare "✓" character. */
function Perk({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <li className="flex items-start gap-2.5">
      <Check
        className={`mt-0.5 size-4 shrink-0 ${muted ? "text-primary" : "text-foreground"}`}
        aria-hidden
      />
      <span>{children}</span>
    </li>
  )
}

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
      <div className="mx-auto max-w-4xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Pricing</h2>

          <p className="mt-3 text-muted-foreground">
            Start free. Upgrade to Pro whenever you want unlimited AI analysis.
          </p>
        </div>

        <div className="mt-10 grid gap-6 text-left sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-background p-8">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">Free</h3>
              <span className="numeric text-2xl font-bold">$0</span>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              <Perk>Unlimited visa readiness checks</Perk>
              <Perk>
                Up to <span className="numeric">30</span> AI document analyses
                per day
              </Perk>
              <Perk>Application history and dashboard</Perk>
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
          <div className="rounded-2xl bg-foreground p-8 text-background">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold text-background">Pro</h3>
              <span className="numeric text-2xl font-bold text-primary">
                GH₵130<span className="text-base font-normal">/mo</span>
              </span>
            </div>

            <ul className="mt-6 space-y-3 text-sm text-background/70">
              <Perk muted>Everything in Free</Perk>
              <Perk muted>Unlimited AI document analyses</Perk>
              <Perk muted>Priority processing</Perk>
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
