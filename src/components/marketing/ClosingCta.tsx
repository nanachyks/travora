import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"

/**
 * The single lime band on the page. Sat between the sage FAQ and the ink
 * footer, it is the one surface that carries the accent at full bleed —
 * which is what makes it read as the page's resolution rather than just
 * another section. Text is ink, never white: white on lime fails contrast.
 */
function ClosingCta() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <section className="surface-lime px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Find the gaps while you can still close them
          </h2>

          <p className="surface-muted mt-4 text-lg">
            Most refusals come down to something missing or inconsistent —
            not to the applicant. Check what yours looks like before the
            embassy does.
          </p>

          <div className="mt-8">
            <Button
              size="lg"
              variant="inverse"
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
