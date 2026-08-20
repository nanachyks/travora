import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { getUnlockPrice, UNLOCK_PRICE_GHS } from "@/lib/billing"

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

/**
 * Pricing is per application, not per month.
 *
 * A visa application is a one-off event — you apply, you wait, you get a
 * decision. A monthly subscription asked people to keep paying for months
 * they would never use, which is a harder sell than the price alone.
 *
 * The unlock is deliberately anchored against the visa fee itself: a UK
 * visitor visa from Ghana runs roughly GHS 2,400 in non-refundable fees, so
 * this is a small fraction of what is already at risk.
 */
function Pricing() {
  const navigate = useNavigate()
  const { user } = useAuth()

  // The quote endpoint is public, so signed-out visitors see the real price
  // too. Falls back to the constant if the call fails.
  const [price, setPrice] = useState(UNLOCK_PRICE_GHS)

  useEffect(() => {
    getUnlockPrice().then(setPrice)
  }, [])

  return (
    <section
      id="pricing"
      className="scroll-mt-24 border-t border-border bg-card px-6 py-16 text-foreground sm:py-24"
    >
      <div className="mx-auto max-w-4xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Pay once, per application
          </h2>

          <p className="mt-3 text-muted-foreground">
            No subscription. You are applying for a visa, not signing up for
            a monthly service.
          </p>
        </div>

        <div className="mt-10 grid gap-6 text-left sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-background p-8">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-semibold">Free</h3>
              <span className="numeric text-2xl font-bold">GH₵0</span>
            </div>

            <p className="mt-2 text-sm text-muted-foreground">
              Enough to run one full check and see what Travora finds.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              <Perk>Unlimited readiness scores</Perk>
              <Perk>
                <span className="numeric">10</span> AI document analyses
              </Perk>
              <Perk>Full requirement checklists</Perk>
              <Perk>Application history and dashboard</Perk>
            </ul>

            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate(user ? "/check" : "/register")}
              className="mt-8 w-full"
            >
              {user ? "Run a check" : "Get started free"}
            </Button>
          </div>

          {/* Polarity-flipped featured tier: ink surface with lime accent */}
          <div className="rounded-2xl bg-foreground p-8 text-background">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-xl font-semibold text-background">
                Application unlock
              </h3>
              <span className="numeric shrink-0 text-2xl font-bold text-primary">
                GH₵{price}
              </span>
            </div>

            <p className="mt-2 text-sm text-background/70">
              One payment, one application. Nothing recurring, nothing to
                cancel.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-background/70">
              <Perk muted>Unlimited AI analyses for that application</Perk>
              <Perk muted>Re-check as many times as you need</Perk>
              <Perk muted>Downloadable PDF report</Perk>
              <Perk muted>Priority processing</Perk>
            </ul>

            <Button
              size="lg"
              onClick={() => navigate(user ? "/dashboard" : "/register")}
              className="mt-8 w-full"
            >
              {user ? "Choose an application" : "Start free, unlock later"}
            </Button>

            <p className="mt-4 text-xs leading-relaxed text-background/50">
              For scale: a UK visitor visa from Ghana costs around GH₵2,400
              in fees, and is not refunded if it is refused.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Pricing
