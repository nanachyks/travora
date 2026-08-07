import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"

function Hero() {
  const navigate = useNavigate()

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6">

      <div className="relative z-10 mx-auto max-w-4xl text-center">

        <div className="mb-6 inline-flex rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground/70">
          🌍 AI-powered visa intelligence
        </div>


        <h1 className="text-4xl font-black tracking-tight text-foreground sm:text-5xl md:text-7xl">
          Know your visa chances
          <span className="block">
            before you apply
          </span>
        </h1>


        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Travora analyzes your travel profile and helps you understand
          visa requirements, document strength, and potential risks.
        </p>


        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">

          <Button size="lg" onClick={() => navigate("/check")}>
            Check My Eligibility
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={() =>
              document
                .getElementById("how-it-works")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Learn More
          </Button>

        </div>

      </div>

    </section>
  )
}

export default Hero
