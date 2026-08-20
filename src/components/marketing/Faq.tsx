/**
 * Native <details>/<summary> accordion — keyboard accessible and functional
 * without JavaScript, so no ARIA wiring to get wrong. The chevron is a
 * lucide glyph rotated by the open state.
 */
import { ChevronDown } from "lucide-react"

const faqs: { question: string; answer: string }[] = [
  {
    question: "Does a high score mean my visa will be approved?",
    answer:
      "No, and Travora will never claim otherwise. The score measures how complete and well-supported your application is — whether your documents are present, consistent, and meet the published thresholds. Approval is an officer's decision based on factors no tool can see. A strong score means you have not left obvious gaps, not that you will be approved.",
  },
  {
    question: "How accurate are the financial thresholds?",
    answer:
      "Where a government publishes a figure — UK student maintenance, Canada's IRCC funds requirement, the Schengen €30,000 insurance minimum — Travora uses it. Elsewhere the figures are a reasonable planning cushion rather than an official number. They are illustrative guidance, not legal advice, and you should confirm with the relevant embassy before applying.",
  },
  {
    question: "What file types can I upload?",
    answer:
      "PDF, JPG and PNG, up to 15MB per file. Filenames do not matter — Travora reads the content of each document to work out what it is, so a bank statement saved as 'scan_04.pdf' is still recognised and checked against the right requirement.",
  },
  {
    question: "Can I report my income in cedis?",
    answer:
      "Yes. Report income and available funds in your own currency — cedis, naira, shillings, rand, rupees, pounds, euros or dollars. Travora converts and compares against the destination's threshold, so you can see exactly how far above or below it you are.",
  },
  {
    question: "What happens to my documents after the analysis?",
    answer:
      "They stay in private storage tied to your account, so you can revisit a past check without re-uploading. Text is extracted in your own browser, and only that text is sent for analysis — the original file never reaches the AI provider. Deleting your account removes the files and every associated record.",
  },
  {
    question: "Do I need to pay to use it?",
    answer:
      "Not to start. Readiness scores and requirement checklists are free and unlimited, and you get 10 AI document analyses free — enough to work through a full checklist once. After that you can unlock a single application for GH₵45, which covers unlimited analyses for that application. There is no subscription: you are applying for a visa, not signing up for a monthly service.",
  },
  {
    question: "Why pay per application instead of monthly?",
    answer:
      "Because that is how the product is actually used. You apply, you wait a few weeks, you get a decision — and then you do not need Travora again for a long time. Charging monthly would mean paying for months you never use. One payment per application is honest about that, and it costs a fraction of the visa fee it is protecting.",
  },
]

function Faq() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 border-t border-border bg-background px-6 py-16 text-foreground sm:py-24"
    >
      <div className="mx-auto max-w-3xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Questions worth asking
          </h2>

          <p className="mt-3 text-muted-foreground">
            Particularly the first one.
          </p>
        </div>

        <div className="mt-10 divide-y divide-border border-y border-border">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                <span>{faq.question}</span>

                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                  aria-hidden
                />
              </summary>

              <p className="max-w-prose pb-4 text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Faq
