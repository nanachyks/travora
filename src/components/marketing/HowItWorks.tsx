/**
 * Numbered vertical rail rather than three identical tiles. The equal-column
 * card row is the single most recognisable AI-generated layout, and a
 * connected rail also communicates sequence, which three tiles do not.
 * See DESIGN.md §6.
 */
const steps = [
  {
    number: "01",
    title: "Tell us about your trip",
    description:
      "Answer a few questions about your destination, visa type, employment, and finances.",
  },
  {
    number: "02",
    title: "Upload your documents",
    description:
      "Travora reads your passport, bank statements, and supporting letters from the file content itself — not the file name.",
  },
  {
    number: "03",
    title: "See what is missing",
    description:
      "Get a readiness score, the documents still outstanding, and specific fixes — before you submit anything.",
  },
]

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="surface-ink scroll-mt-24 px-6 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            How Travora works
          </h2>

          <p className="surface-muted mt-3">
            Three steps between you and knowing exactly where you stand.
          </p>
        </div>

        <ol className="mt-14 max-w-3xl">
          {steps.map((step, index) => (
            <li key={step.number} className="relative grid grid-cols-[auto_1fr] gap-6">
              {/* Connecting rail — omitted on the final step */}
              <div className="flex flex-col items-center">
                <div className="numeric flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {step.number}
                </div>

                {index < steps.length - 1 && (
                  <div
                    className="my-2 w-px flex-1 bg-background/15"
                    aria-hidden
                  />
                )}
              </div>

              <div className={index < steps.length - 1 ? "pb-10" : ""}>
                <h3 className="pt-3 text-lg font-semibold">{step.title}</h3>
                <p className="surface-muted mt-2 max-w-prose text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default HowItWorks
