const features = [
  {
    icon: "📊",
    title: "AI Readiness Score",
    description:
      "A clear 0-100 score measuring how complete and well-supported your application is, not a prediction of approval.",
  },
  {
    icon: "📄",
    title: "Smart Document Analysis",
    description:
      "Upload passports, bank statements, and letters. Travora reads the actual content, not just the file name.",
  },
  {
    icon: "🌍",
    title: "Works in your currency",
    description:
      "Report income and funds in your own currency. Travora evaluates financial strength consistently either way.",
  },
  {
    icon: "🗂️",
    title: "Track every application",
    description:
      "Every check you run is saved to your dashboard, so you can revisit your score and pick up where you left off.",
  },
]

function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-24 border-t border-border bg-card px-6 py-16 text-foreground sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-black md:text-4xl">
          Everything you need to prepare
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
          Built around the documents and details real visa officers look for.
        </p>

        <div className="mt-14 grid gap-6 sm:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-3xl bg-secondary p-6"
            >
              <div className="text-2xl">{feature.icon}</div>

              <h3 className="mt-3 text-lg font-semibold">{feature.title}</h3>

              <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features
