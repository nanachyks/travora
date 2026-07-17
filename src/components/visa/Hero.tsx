import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"

function Hero() {
  const navigate = useNavigate()

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden">

      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-black" />

      <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">

        <div className="mb-6 inline-flex rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 backdrop-blur">
          🌍 AI-powered visa intelligence
        </div>


        <h1 className="text-5xl font-bold tracking-tight md:text-7xl">
          Know your visa chances
          <span className="block text-blue-400">
            before you apply
          </span>
        </h1>


        <p className="mx-auto mt-6 max-w-2xl text-lg text-white/70">
          Travora analyzes your travel profile and helps you understand
          visa requirements, document strength, and potential risks.
        </p>


        <div className="mt-10 flex justify-center gap-4">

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
