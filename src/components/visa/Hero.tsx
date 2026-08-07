import { useNavigate } from "react-router-dom"
import { ShieldCheck, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Asymmetric hero: copy on the left, a real product artefact on the right.
 *
 * Travora's whole proposition is "see your readiness score" — so the score
 * card is rendered here rather than described. Centered, text-only heroes
 * and second "Learn more" CTAs are banned. See DESIGN.md §5.
 */
function Hero() {
  const navigate = useNavigate()

  return (
    <section className="relative flex min-h-[100dvh] items-center overflow-hidden bg-background px-6 pt-24 pb-16">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">

        {/* Copy column */}
        <div className="animate-rise">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            AI-assisted visa readiness
          </p>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Know where your
            <span className="block">application stands</span>
            <span className="block">before you apply</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Travora reads your documents, checks them against what your
            destination actually requires, and shows you exactly what is
            missing — while there is still time to fix it.
          </p>

          <div className="mt-9">
            <Button size="lg" onClick={() => navigate("/check")}>
              Check my readiness
            </Button>
          </div>

          <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            Free to start. Your documents stay private to your account.
          </p>
        </div>

        {/* Product artefact — an example readiness card, not a real result */}
        <div className="animate-rise [animation-delay:120ms]">
          <div
            role="img"
            aria-label="Example Travora readiness card showing a score of 72 out of 100 for a Canada student visa, with two items still outstanding."
            className="rounded-2xl border border-border bg-card p-6 shadow-[0_24px_50px_-20px_rgba(14,15,12,0.18)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Example readiness
                </p>
                <p className="mt-1.5 font-semibold">Canada · Student visa</p>
              </div>

              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                Needs work
              </span>
            </div>

            <div className="mt-7">
              <div className="flex items-baseline gap-2">
                <span className="numeric text-5xl font-bold text-score-medium">72</span>
                <span className="numeric text-lg text-muted-foreground">/100</span>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-score-warning"
                  style={{ width: "72%" }}
                />
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                Measures how complete and well-supported an application is —
                not whether the embassy will approve it.
              </p>
            </div>

            <div className="mt-7 space-y-3 border-t border-border pt-6">
              <p className="text-sm font-semibold">Still outstanding</p>

              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-score-medium" aria-hidden />
                <span>
                  Proof of funds is{" "}
                  <span className="numeric font-medium text-foreground">GH₵14,200</span>{" "}
                  below the threshold for this visa
                </span>
              </div>

              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-score-medium" aria-hidden />
                <span>No letter of acceptance detected in your uploads</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}

export default Hero
