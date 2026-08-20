import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { deleteApplication, listApplications } from "@/lib/applications"
import { scoreTier } from "@/lib/visaScore"
import { useAuth } from "@/context/useAuth"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

/**
 * Score colours are derived from scoreTier() rather than hardcoded, so a
 * weak application never renders in the same green as a strong one.
 * See DESIGN.md — "The score must never lie."
 */
const TIER_TEXT: Record<ReturnType<typeof scoreTier>, string> = {
  strong: "text-score-strong",
  medium: "text-score-medium",
  weak: "text-destructive",
}

const TIER_LABEL: Record<ReturnType<typeof scoreTier>, string> = {
  strong: "Well prepared",
  medium: "Needs work",
  weak: "Not ready",
}

type ApplicationRow = {
  id: string
  destination_country: string
  visa_type: string | null
  status: string
  created_at: string
  visa_scores: { score: number; created_at: string }[]
}

function Dashboard() {
  useDocumentMeta({
    title: "Dashboard",
  })

  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  const [applications, setApplications] = useState<ApplicationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    listApplications()
      .then((data) => setApplications((data ?? []) as ApplicationRow[]))
      .catch((err) => {
        console.error("Failed to load applications:", err)
        setError("Couldn't load your applications.")
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(e: React.MouseEvent, id: string, destination: string) {
    e.stopPropagation()

    if (
      !window.confirm(
        `Delete your ${destination} application? This removes its score, uploaded documents, and AI analysis permanently — this can't be undone.`
      )
    ) {
      return
    }

    setDeleteError(null)
    setDeletingId(id)

    try {
      await deleteApplication(id)
      setApplications((prev) => prev.filter((app) => app.id !== id))
    } catch (err) {
      console.error("Failed to delete application:", err)
      setDeleteError(err instanceof Error ? err.message : "Failed to delete application.")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="min-h-screen bg-background px-6 py-20 text-foreground">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your Travora Dashboard</h1>
            <p className="mt-2 text-muted-foreground">
              {user?.email ? `Signed in as ${user.email}` : "Track your visa readiness."}
            </p>
          </div>

          <div className="flex gap-3">
            <Button onClick={() => navigate("/check")}>
              New Visa Check
            </Button>
            <Button variant="ghost" onClick={() => signOut().then(() => navigate("/"))}>
              Log out
            </Button>
          </div>
        </div>

        {deleteError && (
          <p className="mt-6 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">{deleteError}</p>
        )}

        <div className="mt-10">
          {loading && <p className="text-muted-foreground">Loading your applications...</p>}

          {!loading && error && <p className="text-destructive">{error}</p>}

          {!loading && !error && applications.length === 0 && (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              {/* Composed empty state: shows what a populated row looks like
                  rather than a bare "no data" line. See DESIGN.md §4. */}
              <div
                aria-hidden
                className="mx-auto flex max-w-sm items-center justify-between gap-4 rounded-xl border border-dashed border-border p-4 opacity-50"
              >
                <div className="text-left">
                  <div className="h-3 w-24 rounded bg-muted-foreground/20" />
                  <div className="mt-2 h-2.5 w-32 rounded bg-muted-foreground/15" />
                </div>
                <div className="font-mono text-2xl font-bold text-muted-foreground/40">
                  --%
                </div>
              </div>

              <p className="mt-6 font-medium">No readiness checks yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Run your first check to see how complete your application looks.
              </p>

              <Button onClick={() => navigate("/check")} size="lg" className="mt-6">
                Check Your Visa Eligibility
              </Button>
            </div>
          )}

          {!loading && !error && applications.length > 0 && (
            <div className="grid gap-4">
              {applications.map((app) => {
                const latestScore = app.visa_scores?.[0]?.score ?? 0
                const tier = scoreTier(latestScore)

                return (
                  <div
                    key={app.id}
                    onClick={() => navigate(`/application/${app.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-left transition hover:bg-secondary"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{app.destination_country}</p>
                      <p className="text-sm text-muted-foreground">
                        {app.visa_type ?? "Visa"} &middot;{" "}
                        {new Date(app.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className={`font-mono text-2xl font-bold ${TIER_TEXT[tier]}`}>
                          {latestScore}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {TIER_LABEL[tier]}
                        </div>
                      </div>

                      <button
                        onClick={(e) => handleDelete(e, app.id, app.destination_country)}
                        disabled={deletingId === app.id}
                        className="min-h-11 rounded-full border border-destructive/30 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      >
                        {deletingId === app.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default Dashboard
