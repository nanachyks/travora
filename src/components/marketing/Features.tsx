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
      className="scroll-mt-24 border-t border-white/10 bg-black px-6 py-24 text-white"
    >
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-3xl font-bold md:text-4xl">
          Everything you need to prepare
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-center text-white/60">
          Built around the documents and details real visa officers look for.
        </p>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <div className="text-2xl">{feature.icon}</div>

              <h3 className="mt-3 text-lg font-semibold">{feature.title}</h3>

              <p className="mt-2 text-sm text-white/60">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features
