import { useEffect, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { getApplication } from "@/lib/applications"
import { getLatestDocumentAnalysis, listDocuments, type StoredDocument } from "@/lib/documents"
import { getDocumentSignedUrl } from "@/lib/storage"
import { getVisaRequirementProfile } from "@/lib/visaRequirements"

type DocumentsReviewedEntry = {
  fileName?: string
  documentType?: string
  confidence?: string
}

type AiAnalysis = {
  score?: number
  riskLevel?: string
  documentsReviewed?: DocumentsReviewedEntry[]
  recommendations?: string[]
  [key: string]: unknown
}

function ApplicantDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const { id } = useParams()

  const [loading, setLoading] = useState(!location.state?.formData)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{
    score: number
    formData: Record<string, unknown>
  } | null>(null)

  const [documents, setDocuments] = useState<StoredDocument[]>([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [openingDocId, setOpeningDocId] = useState<string | null>(null)

  // The AI document review is shown immediately via router state right
  // after a user runs it, but that state is lost on refresh or when this
  // application is reopened later from the Dashboard list. So we also
  // fetch the last saved analysis from the DB, and prefer whichever is
  // freshest: router state if we just arrived from Document Review,
  // otherwise the persisted one.
  const [savedAnalysis, setSavedAnalysis] = useState<AiAnalysis | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(true)

  useEffect(() => {
    if (location.state?.formData || !id) return

    let cancelled = false

    getApplication(id)
      .then((application) => {
        if (cancelled) return

        const latestScore = application.visa_scores?.[0]?.score ?? 0

        setLoaded({
          score: latestScore,
          formData: application.form_data ?? {},
        })
      })
      .catch((error) => {
        if (cancelled) return
        console.error("Failed to load application:", error)
        setLoadError("Couldn't load this application.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, location.state])

  useEffect(() => {
    if (!id) {
      setDocumentsLoading(false)
      return
    }

    listDocuments(id)
      .then(setDocuments)
      .catch((error) => console.error("Failed to load documents:", error))
      .finally(() => setDocumentsLoading(false))
  }, [id])

  useEffect(() => {
    if (!id) {
      setAnalysisLoading(false)
      return
    }

    getLatestDocumentAnalysis(id)
      .then((record) => setSavedAnalysis((record?.ai_result as AiAnalysis) ?? null))
      .catch((error) => console.error("Failed to load document analysis:", error))
      .finally(() => setAnalysisLoading(false))
  }, [id])

  async function handleViewDocument(doc: StoredDocument) {
    if (!doc.storage_path) return

    setOpeningDocId(doc.id)

    try {
      const url = await getDocumentSignedUrl(doc.storage_path)
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (error) {
      console.error("Failed to open document:", error)
    } finally {
      setOpeningDocId(null)
    }
  }

  const initialScore = location.state?.score ?? loaded?.score ?? 0
  const formData = location.state?.formData ?? loaded?.formData
  const analysis: AiAnalysis | null = location.state?.analysis ?? savedAnalysis

  const hasAiReview = !analysisLoading && analysis != null && typeof analysis.score === "number"
  const displayScore = hasAiReview ? (analysis!.score as number) : initialScore

  const riskLevel =
    analysis?.riskLevel ??
    (displayScore >= 80 ? "Low" : displayScore >= 50 ? "Medium" : "High")

  const scoreColor =
    displayScore >= 80
      ? "text-score-strong"
      : displayScore >= 50
      ? "text-score-medium"
      : "text-destructive"

  const scoreBarColor =
    displayScore >= 80
      ? "bg-score-strong"
      : displayScore >= 50
      ? "bg-score-warning"
      : "bg-destructive"

  // Recompute document completion from whichever analysis we have, so it
  // survives a reload instead of resetting to 0/8.
  const requiredDocuments = getVisaRequirementProfile(
    formData?.visaType as string,
    formData?.destination as string
  ).documentChecklist
  const documentsReviewed = analysis?.documentsReviewed ?? []
  const detectedDocumentTypes = documentsReviewed
    .map((doc) => doc.documentType?.toLowerCase())
    .filter((type): type is string => !!type)

  function normalizeDocName(value: string) {
    return value.toLowerCase().replace(/[^a-z]/g, "")
  }

  function isDocumentDetected(documentName: string) {
    const name = normalizeDocName(documentName)
    return detectedDocumentTypes.some((doc) => {
      const normalizedDoc = normalizeDocName(doc)
      return name.includes(normalizedDoc) || normalizedDoc.includes(name)
    })
  }

  const documentsCompleted = hasAiReview
    ? requiredDocuments.filter((doc) => isDocumentDetected(doc)).length
    : location.state?.documentsCompleted ?? 0

  const recommendations = analysis?.recommendations ?? []

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24 bg-background text-muted-foreground">
        Loading your application...
      </main>
    )
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24 bg-background text-muted-foreground">
        {loadError}
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background px-6 py-20 text-foreground">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-black">Your Travora Dashboard 👋</h1>
            <p className="mt-2 text-muted-foreground">
              Track your visa readiness and improve your application strength.
            </p>
          </div>

          {/* Summary Cards */}
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {/* Score */}
            <div className="rounded-3xl bg-secondary p-5">
              <p className="text-muted-foreground">Visa Readiness Score</p>

              <h2 className={`mt-3 text-5xl font-black ${scoreColor}`}>{displayScore}%</h2>

              <p className="mt-2 text-sm text-muted-foreground">
                {hasAiReview
                  ? "Updated by AI document review"
                  : "Initial estimate — upload documents for a full AI review"}
              </p>

              {hasAiReview && initialScore !== displayScore && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Initial estimate before document review: {initialScore}%
                </p>
              )}
            </div>

            {/* Documents */}
            <div className="rounded-3xl bg-secondary p-5">
              <p className="text-muted-foreground">Documents Completed</p>

              <h2 className="mt-3 text-4xl font-black">
                {documentsCompleted}/{requiredDocuments.length}
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">Upload missing evidence</p>
            </div>

            {/* Risk */}
            <div className="rounded-3xl bg-secondary p-5">
              <p className="text-muted-foreground">Application Risk</p>

              <h2 className={`mt-3 text-4xl font-black ${scoreColor}`}>{riskLevel}</h2>

              <p className="mt-2 text-sm text-muted-foreground">Based on your current profile</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-8 rounded-3xl bg-secondary p-6">
            <div className="flex justify-between">
              <h2 className="text-xl font-semibold">Visa Preparation Progress</h2>
              <span className="text-muted-foreground">{displayScore}%</span>
            </div>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-border">
              <div
                className={`h-full rounded-full ${scoreBarColor}`}
                style={{ width: `${displayScore}%` }}
              />
            </div>
          </div>

          {/* Application Details */}
          <div className="mt-8 rounded-3xl bg-secondary p-6">
            <h2 className="text-xl font-semibold">Application Details</h2>

            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Info label="Destination" value={formData?.destination as string} />
              <Info label="Visa Type" value={formData?.visaType as string} />
              <Info label="Purpose" value={formData?.purpose as string} />
              <Info label="Duration" value={formData?.duration as string} />
            </div>
          </div>

          {/* Uploaded Documents */}
          <div className="mt-8 rounded-3xl bg-secondary p-6">
            <h2 className="text-xl font-semibold">Uploaded Documents</h2>

            {documentsLoading ? (
              <p className="mt-4 text-sm text-muted-foreground">Loading your documents...</p>
            ) : documents.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No documents uploaded yet for this application.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-2xl bg-card p-3"
                  >
                    <div>
                      <p className="text-sm">{doc.file_name}</p>
                      <p className="text-xs text-muted-foreground">{doc.document_type ?? "Unclassified"}</p>
                    </div>

                    {doc.storage_path ? (
                      <button
                        onClick={() => handleViewDocument(doc)}
                        disabled={openingDocId === doc.id}
                        className="text-sm text-score-strong hover:underline disabled:opacity-50"
                      >
                        {openingDocId === doc.id ? "Opening..." : "View"}
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not available</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Recommendations */}
          <div className="mt-8 rounded-3xl bg-secondary p-6">
            <h2 className="text-xl font-semibold">AI Recommendations</h2>

            <ul className="mt-4 space-y-3 text-muted-foreground">
              {recommendations.length ? (
                recommendations.map((item, index) => <li key={index}>✓ {item}</li>)
              ) : (
                <>
                  <li>⚠ Upload supporting documents</li>
                  <li>✓ Strengthen financial evidence</li>
                  <li>✓ Review travel history</li>
                </>
              )}
            </ul>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col gap-4 sm:flex-row justify-center">
            <button
              onClick={() =>
                navigate("/documents", {
                  state: { formData, applicationId: id },
                })
              }
              className="rounded-3xl bg-primary px-8 py-3 font-semibold text-primary-foreground hover:bg-primary/90 transition"
            >
              Review Documents
            </button>

            <button
              onClick={() => navigate("/check")}
              className="rounded-3xl border border-input bg-card px-8 py-3 font-semibold hover:bg-secondary transition"
            >
              New Assessment
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p>{value || "Not provided"}</p>
    </div>
  )
}

export default ApplicantDashboard
