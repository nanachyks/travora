import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { deleteApplication, listApplications } from "@/lib/applications"
import { useAuth } from "@/context/AuthContext"

type ApplicationRow = {
  id: string
  destination_country: string
  visa_type: string | null
  status: string
  created_at: string
  visa_scores: { score: number; created_at: string }[]
}

function Dashboard() {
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
            <h1 className="text-3xl font-black">Your Travora Dashboard</h1>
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
            <div className="rounded-3xl border border-border bg-card p-8 text-center">
              <p className="text-muted-foreground">
                You haven't run a visa readiness check yet.
              </p>
              <Button
                onClick={() => navigate("/check")}
                className="mt-4"
              >
                Check Your Visa Eligibility
              </Button>
            </div>
          )}

          {!loading && !error && applications.length > 0 && (
            <div className="grid gap-4">
              {applications.map((app) => {
                const latestScore = app.visa_scores?.[0]?.score ?? 0

                return (
                  <div
                    key={app.id}
                    onClick={() => navigate(`/application/${app.id}`)}
                    className="flex cursor-pointer items-center justify-between rounded-3xl border border-border bg-card p-5 text-left transition hover:bg-secondary"
                  >
                    <div>
                      <p className="font-semibold">{app.destination_country}</p>
                      <p className="text-sm text-muted-foreground">
                        {app.visa_type ?? "Visa"} &middot;{" "}
                        {new Date(app.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-2xl font-black text-score-strong">
                        {latestScore}%
                      </div>

                      <button
                        onClick={(e) => handleDelete(e, app.id, app.destination_country)}
                        disabled={deletingId === app.id}
                        className="rounded-full border border-destructive/30 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 disabled:opacity-50"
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
