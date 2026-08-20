import { useEffect, useState } from "react"
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { Check, LockOpen, TriangleAlert } from "lucide-react"
import { getApplication } from "@/lib/applications"
import { getLatestDocumentAnalysis, listDocuments, type StoredDocument } from "@/lib/documents"
import { getDocumentSignedUrl } from "@/lib/storage"
import { getVisaRequirementProfile } from "@/lib/visaRequirements"
import { scoreTier } from "@/lib/visaScore"
import {
  getFreeUsage,
  getUnlockQuote,
  isApplicationUnlocked,
  startCheckout,
  verifyPayment,
  UNLOCK_PRICE_GHS,
  type FreeUsage,
} from "@/lib/billing"
import { Button } from "@/components/ui/button"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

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
  useDocumentMeta({
    title: "Application",
  })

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
  const [documentsLoading, setDocumentsLoading] = useState(!!id)
  const [openingDocId, setOpeningDocId] = useState<string | null>(null)

  // The AI document review is shown immediately via router state right
  // after a user runs it, but that state is lost on refresh or when this
  // application is reopened later from the Dashboard list. So we also
  // fetch the last saved analysis from the DB, and prefer whichever is
  // freshest: router state if we just arrived from Document Review,
  // otherwise the persisted one.
  const [savedAnalysis, setSavedAnalysis] = useState<AiAnalysis | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(!!id)

  // Billing: unlocks are per application, so this page is where the state
  // lives — Settings has no account-wide plan to show any more.
  const [searchParams] = useSearchParams()
  const justUnlocked = searchParams.get("unlocked") === "1"
  const [unlocked, setUnlocked] = useState(false)
  const [freeUsage, setFreeUsage] = useState<FreeUsage | null>(null)
  const [unlockLoading, setUnlockLoading] = useState(false)
  const [unlockError, setUnlockError] = useState<string | null>(null)
  // Starts at the fallback and is replaced by the real configured amount,
  // so the button never quotes a price Paystack won't charge.
  const [unlockPrice, setUnlockPrice] = useState(UNLOCK_PRICE_GHS)
  // Defaults to "live" so a failed quote never disguises a real charge.
  const [payMode, setPayMode] = useState<"test" | "live">("live")

  // Paystack appends the reference to the callback URL. Its presence means
  // the user has just come back from checkout.
  const paymentReference =
    searchParams.get("reference") ?? searchParams.get("trxref")
  const [confirming, setConfirming] = useState(!!paymentReference)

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
    if (!id) return

    let cancelled = false

    listDocuments(id)
      .then((docs) => {
        if (!cancelled) setDocuments(docs)
      })
      .catch((error) => console.error("Failed to load documents:", error))
      .finally(() => {
        if (!cancelled) setDocumentsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!id) return

    let cancelled = false

    getLatestDocumentAnalysis(id)
      .then((record) => {
        if (!cancelled) setSavedAnalysis((record?.ai_result as AiAnalysis) ?? null)
      })
      .catch((error) => console.error("Failed to load document analysis:", error))
      .finally(() => {
        if (!cancelled) setAnalysisLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!id) return

    isApplicationUnlocked(id)
      .then(setUnlocked)
      .catch((error) => console.error("Failed to load unlock state:", error))

    getFreeUsage()
      .then(setFreeUsage)
      .catch((error) => console.error("Failed to load usage:", error))

    getUnlockQuote().then((quote) => {
      setUnlockPrice(quote.price)
      setPayMode(quote.mode)
    })
    // justUnlocked re-runs this straight after the Paystack redirect, so the
    // banner and button settle once the webhook has landed.
  }, [id, justUnlocked])

  // Confirm the payment ourselves rather than trusting the webhook alone.
  // Mobile money settles after the payer approves on their phone, so a
  // "pending" result on the first check is normal — we poll briefly rather
  // than declaring failure.
  useEffect(() => {
    if (!paymentReference) return

    let cancelled = false
    let attempts = 0
    const MAX_ATTEMPTS = 10

    async function confirm() {
      if (cancelled) return

      try {
        const result = await verifyPayment(paymentReference!)

        if (cancelled) return

        if (result.unlocked) {
          setUnlocked(true)
          setConfirming(false)
          return
        }

        if (result.status === "pending" && attempts < MAX_ATTEMPTS) {
          attempts += 1
          window.setTimeout(confirm, 3000)
          return
        }

        setConfirming(false)

        if (result.status === "abandoned") {
          setUnlockError("That payment wasn't completed. Nothing was charged.")
        } else if (result.status === "underpaid") {
          setUnlockError(
            "The amount received didn't cover the unlock. Please contact support."
          )
        } else if (result.status === "pending") {
          setUnlockError(
            "Your payment is still being confirmed by Paystack. Refresh in a moment — if it doesn't clear, contact support and we'll sort it out."
          )
        }
      } catch (error) {
        if (cancelled) return
        console.error("Payment verification failed:", error)
        setConfirming(false)
      }
    }

    confirm()

    return () => {
      cancelled = true
    }
  }, [paymentReference])

  async function handleUnlock() {
    if (!id) return

    setUnlockError(null)
    setUnlockLoading(true)

    try {
      await startCheckout(id)
    } catch (error) {
      setUnlockLoading(false)
      setUnlockError(
        error instanceof Error ? error.message : "Couldn't start checkout."
      )
    }
  }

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

  // Tier colours derive from scoreTier() so every score surface in the app
  // agrees. See DESIGN.md — "The score must never lie."
  const tier = scoreTier(displayScore)

  const scoreColor = {
    strong: "text-score-strong",
    medium: "text-score-medium",
    weak: "text-destructive",
  }[tier]

  const scoreBarColor = {
    strong: "bg-score-strong",
    medium: "bg-score-warning",
    weak: "bg-destructive",
  }[tier]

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
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your Travora Dashboard</h1>
            <p className="mt-2 text-muted-foreground">
              Track your visa readiness and improve your application strength.
            </p>
          </div>

          {/* Unlock state for this application */}
          {confirming && !unlocked ? (
            <p className="mt-6 flex items-start gap-2.5 rounded-2xl bg-secondary p-4 text-sm text-muted-foreground">
              <span className="skeleton mt-0.5 size-4 shrink-0 rounded-full" aria-hidden />
              <span>
                Confirming your payment with Paystack. Mobile money can take a
                few moments to settle — this page will update itself.
              </span>
            </p>
          ) : unlocked ? (
            <p className="mt-6 flex items-start gap-2.5 rounded-2xl bg-accent p-4 text-sm text-accent-foreground">
              <LockOpen className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {justUnlocked
                  ? "Payment received — this application is unlocked. Analyse it as many times as you need."
                  : "This application is unlocked. Analyse it as many times as you need."}
              </span>
            </p>
          ) : (
            <div className="mt-6 rounded-2xl border border-border bg-secondary p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {freeUsage && freeUsage.remaining > 0
                      ? `${freeUsage.remaining} free ${
                          freeUsage.remaining === 1 ? "analysis" : "analyses"
                        } left on your account`
                      : "You've used your free analyses"}
                  </p>

                  <p className="mt-1 max-w-md text-sm text-muted-foreground">
                    Unlock this application for{" "}
                    <span className="numeric font-medium text-foreground">
                      GH₵{unlockPrice}
                    </span>{" "}
                    to analyse it without limit. One payment for this
                    application — no subscription.
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Button onClick={handleUnlock} disabled={unlockLoading}>
                    {unlockLoading
                      ? "Redirecting..."
                      : `Unlock — GH₵${unlockPrice}`}
                  </Button>

                  {payMode === "test" && (
                    <span className="rounded-full bg-score-warning/20 px-2.5 py-1 text-xs font-medium text-score-warning-foreground">
                      Paystack test mode — no real payment
                    </span>
                  )}
                </div>
              </div>

              {justUnlocked && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Payment is still being confirmed. This usually takes a few
                  seconds — refresh if it doesn't update shortly.
                </p>
              )}

              {unlockError && (
                <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                  {unlockError}
                </p>
              )}
            </div>
          )}

          {/* Summary Cards */}
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {/* Score */}
            <div className="rounded-2xl bg-secondary p-5">
              <p className="text-muted-foreground">Visa Readiness Score</p>

              <h2 className={`numeric mt-3 text-5xl font-bold ${scoreColor}`}>{displayScore}%</h2>

              <p className="mt-2 text-sm text-muted-foreground">
                {hasAiReview
                  ? "Updated by AI document review"
                  : "Initial estimate — upload documents for a full AI review"}
              </p>

              {hasAiReview && initialScore !== displayScore && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Initial estimate before document review: <span className="numeric">{initialScore}%</span>
                </p>
              )}
            </div>

            {/* Documents */}
            <div className="rounded-2xl bg-secondary p-5">
              <p className="text-muted-foreground">Documents Completed</p>

              <h2 className="numeric mt-3 text-4xl font-bold">
                {documentsCompleted}/{requiredDocuments.length}
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">Upload missing evidence</p>
            </div>

            {/* Risk */}
            <div className="rounded-2xl bg-secondary p-5">
              <p className="text-muted-foreground">Application Risk</p>

              <h2 className={`mt-3 text-4xl font-bold ${scoreColor}`}>{riskLevel}</h2>

              <p className="mt-2 text-sm text-muted-foreground">Based on your current profile</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-8 rounded-2xl bg-secondary p-6">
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
          <div className="mt-8 rounded-2xl bg-secondary p-6">
            <h2 className="text-xl font-semibold">Application Details</h2>

            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Info label="Destination" value={formData?.destination as string} />
              <Info label="Visa Type" value={formData?.visaType as string} />
              <Info label="Purpose" value={formData?.purpose as string} />
              <Info label="Duration" value={formData?.duration as string} />
            </div>
          </div>

          {/* Uploaded Documents */}
          <div className="mt-8 rounded-2xl bg-secondary p-6">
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
                    className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm" title={doc.file_name}>
                        {doc.file_name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {doc.document_type ?? "Unclassified"}
                      </p>
                    </div>

                    {doc.storage_path ? (
                      <button
                        onClick={() => handleViewDocument(doc)}
                        disabled={openingDocId === doc.id}
                        className="min-h-11 shrink-0 px-2 text-sm text-score-strong hover:underline disabled:opacity-50"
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
          <div className="mt-8 rounded-2xl bg-secondary p-6">
            <h2 className="text-xl font-semibold">AI Recommendations</h2>

            <ul className="mt-4 space-y-3 text-muted-foreground">
              {recommendations.length ? (
                recommendations.map((item, index) => (
                  <li key={index} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-score-strong" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))
              ) : (
                <>
                  <li className="flex items-start gap-2.5">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-score-medium" aria-hidden />
                    <span>Upload supporting documents</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-score-strong" aria-hidden />
                    <span>Strengthen financial evidence</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-score-strong" aria-hidden />
                    <span>Review travel history</span>
                  </li>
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
              className="rounded-2xl bg-primary px-8 py-3 font-semibold text-primary-foreground hover:bg-primary/90 transition"
            >
              Review Documents
            </button>

            <button
              onClick={() => navigate("/check")}
              className="rounded-2xl border border-input bg-card px-8 py-3 font-semibold hover:bg-secondary transition"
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
