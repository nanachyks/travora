import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"

/**
 * Closing band so the page resolves rather than stopping after pricing.
 * Polarity-flipped to ink, matching the featured pricing tier.
 */
function ClosingCta() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <section className="border-t border-border bg-background px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl rounded-2xl bg-foreground px-6 py-14 text-background sm:px-12">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-background md:text-4xl">
            Find the gaps while you can still close them
          </h2>

          <p className="mt-4 text-background/70">
            Most refusals come down to something missing or inconsistent —
            not to the applicant. Check what yours looks like before the
            embassy does.
          </p>

          <div className="mt-8">
            <Button
              size="lg"
              onClick={() => navigate(user ? "/check" : "/register")}
            >
              {user ? "Run a readiness check" : "Get started free"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ClosingCta
