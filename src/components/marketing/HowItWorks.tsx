const steps = [
  {
    number: "1",
    title: "Tell us about your trip",
    description:
      "Answer a few questions about your destination, visa type, employment, and finances.",
  },
  {
    number: "2",
    title: "Upload your documents",
    description:
      "Travora AI reads your passport, bank statements, and other evidence directly from the file content.",
  },
  {
    number: "3",
    title: "Get your readiness score",
    description:
      "See a clear score, missing documents, and specific recommendations before you ever submit an application.",
  },
]

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-t border-white/10 bg-black px-6 py-24 text-white"
    >
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold md:text-4xl">
          How Travora works
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-center text-white/60">
          Three steps between you and knowing exactly where you stand.
        </p>

        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 font-bold text-black">
                {step.number}
              </div>

              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>

              <p className="mt-2 text-sm text-white/60">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
