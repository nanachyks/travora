import { FileLock, KeyRound, Trash2, UserCheck } from "lucide-react"
import type { LucideIcon } from "lucide-react"

/**
 * Every claim here is verified against the implementation — see the source
 * reference on each item. If any of this changes, this section has to
 * change with it: an inaccurate privacy claim on a product that handles
 * passports is worse than no claim at all.
 */
const guarantees: {
  icon: LucideIcon
  title: string
  description: string
}[] = [
  {
    icon: UserCheck,
    // src/lib/storage.ts — uploads go to a "<user id>/" prefix in a private
    // bucket, matched by storage RLS policies.
    title: "Your documents are yours alone",
    description:
      "Uploads go to a private bucket under your own account prefix, enforced by row-level security. No other user can read them, and they are never listed publicly.",
  },
  {
    icon: FileLock,
    // src/lib/openrouter.ts + documentReader.ts — OCR runs in-browser and
    // only the extracted text is sent to the analysis function.
    title: "Your files never reach the AI provider",
    description:
      "Text is extracted from your documents inside your own browser. Only that text is sent for analysis — the original passport scan or bank statement never leaves your storage.",
  },
  {
    icon: KeyRound,
    // supabase/functions/analyze-document — key held as a server-side secret.
    title: "Keys stay on the server",
    description:
      "AI analysis runs through a server-side function that holds the API credentials. Nothing sensitive is exposed to the browser, and requests are rate-limited per account.",
  },
  {
    icon: Trash2,
    // supabase/functions/delete-account — clears the storage prefix, then
    // deletes the auth user, which cascades every related row.
    title: "Deletion actually deletes",
    description:
      "Deleting your account removes your uploaded files from storage and cascades through every record — applications, scores, analyses and history. Nothing is retained.",
  },
]

function Trust() {
  return (
    <section id="data-handling" className="surface-ink scroll-mt-24 px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            You are uploading a passport.
            <span className="block text-primary">
              Here is what happens to it.
            </span>
          </h2>

          <p className="surface-muted mt-3">
            Travora asks for genuinely sensitive documents, so it should be
            plain about how they are handled.
          </p>
        </div>

        <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {guarantees.map((item) => {
            const Icon = item.icon

            return (
              <div
                key={item.title}
                className="surface-hairline border-t pt-6"
              >
                <Icon className="size-5 text-primary" aria-hidden />

                <h3 className="mt-4 font-semibold">{item.title}</h3>

                <p className="surface-muted mt-2 max-w-prose text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Trust
