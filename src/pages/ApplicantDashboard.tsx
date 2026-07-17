import { useEffect, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { getApplication } from "@/lib/applications"
import { listDocuments, type StoredDocument } from "@/lib/documents"
import { getDocumentSignedUrl } from "@/lib/storage"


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

  // Fast path: came straight from VisaResult with the data already in
  // router state. Slow path: opened this application from the Dashboard
  // list (or a page refresh), so fetch it from Supabase by id.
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

  const score = location.state?.score ?? loaded?.score ?? 0
  const formData = location.state?.formData ?? loaded?.formData
  const analysis = location.state?.analysis
  const documentsCompleted = location.state?.documentsCompleted || 0

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24 bg-black text-white/60">
        Loading your application...
      </main>
    )
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center pt-24 bg-black text-white/60">
        {loadError}
      </main>
    )
  }



  const riskLevel =
    score >= 80
      ? "Low"
      : score >= 50
      ? "Medium"
      : "High"



  const scoreColor =
    score >= 80
      ? "text-green-400"
      : score >= 50
      ? "text-yellow-400"
      : "text-red-400"



  return (

    <main className="min-h-screen bg-black px-6 py-20 text-white">


      <div className="mx-auto max-w-6xl">


        <div
          className="
          rounded-2xl
          border
          border-white/10
          bg-white/5
          p-8
          backdrop-blur-xl
          "
        >



          {/* Header */}

          <div>

            <h1 className="text-3xl font-bold">
              Your Travora Dashboard 👋
            </h1>


            <p className="mt-2 text-white/60">
              Track your visa readiness and improve your application strength.
            </p>


          </div>





          {/* Summary Cards */}


          <div className="mt-8 grid gap-6 md:grid-cols-3">



            {/* Score */}

            <div className="rounded-xl border border-white/10 p-5">


              <p className="text-white/60">
                Visa Readiness Score
              </p>


              <h2 className={`mt-3 text-5xl font-bold ${scoreColor}`}>
                {score}%
              </h2>


              <p className="mt-2 text-sm text-white/50">
                AI confidence assessment
              </p>


            </div>





            {/* Documents */}

            <div className="rounded-xl border border-white/10 p-5">


              <p className="text-white/60">
                Documents Completed
              </p>


              <h2 className="mt-3 text-4xl font-bold">
                {documentsCompleted}/8
              </h2>


              <p className="mt-2 text-sm text-white/50">
                Upload missing evidence
              </p>


            </div>






            {/* Risk */}

            <div className="rounded-xl border border-white/10 p-5">


              <p className="text-white/60">
                Application Risk
              </p>


              <h2 className={`mt-3 text-4xl font-bold ${scoreColor}`}>
                {riskLevel}
              </h2>


              <p className="mt-2 text-sm text-white/50">
                Based on your current profile
              </p>


            </div>


          </div>







          {/* Progress Bar */}


          <div className="mt-8 rounded-xl border border-white/10 p-6">


            <div className="flex justify-between">

              <h2 className="text-xl font-semibold">
                Visa Preparation Progress
              </h2>


              <span className="text-white/60">
                {score}%
              </span>


            </div>



            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">


              <div

                className="h-full rounded-full bg-blue-500"

                style={{
                  width:`${score}%`
                }}

              />


            </div>


          </div>








          {/* Application Details */}


          <div className="mt-8 rounded-xl border border-white/10 p-6">


            <h2 className="text-xl font-semibold">
              Application Details
            </h2>



            <div className="mt-4 grid gap-5 md:grid-cols-2">


              <Info
                label="Destination"
                value={formData?.destination}
              />


              <Info
                label="Visa Type"
                value={formData?.visaType}
              />


              <Info
                label="Purpose"
                value={formData?.purpose}
              />


              <Info
                label="Duration"
                value={formData?.duration}
              />


            </div>


          </div>




          {/* Uploaded Documents */}


          <div className="mt-8 rounded-xl border border-white/10 p-6">


            <h2 className="text-xl font-semibold">
              Uploaded Documents
            </h2>


            {documentsLoading ? (

              <p className="mt-4 text-sm text-white/50">
                Loading your documents...
              </p>

            ) : documents.length === 0 ? (

              <p className="mt-4 text-sm text-white/50">
                No documents uploaded yet for this application.
              </p>

            ) : (

              <div className="mt-4 space-y-3">

                {documents.map((doc) => (

                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 p-3"
                  >

                    <div>
                      <p className="text-sm">
                        {doc.file_name}
                      </p>

                      <p className="text-xs text-white/50">
                        {doc.document_type ?? "Unclassified"}
                      </p>
                    </div>

                    {doc.storage_path ? (
                      <button
                        onClick={() => handleViewDocument(doc)}
                        disabled={openingDocId === doc.id}
                        className="text-sm text-blue-400 hover:underline disabled:opacity-50"
                      >
                        {openingDocId === doc.id ? "Opening..." : "View"}
                      </button>
                    ) : (
                      <span className="text-xs text-white/30">Not available</span>
                    )}

                  </div>

                ))}

              </div>

            )}


          </div>








          {/* AI Recommendations */}


          <div className="mt-8 rounded-xl border border-white/10 p-6">


            <h2 className="text-xl font-semibold">
              AI Recommendations
            </h2>



            <ul className="mt-4 space-y-3 text-white/70">


              {
                analysis?.recommendations?.length ? (

                  analysis.recommendations.map(
                    (item:string,index:number)=>(

                      <li key={index}>
                        ✓ {item}
                      </li>

                    )
                  )

                ) : (

                  <>

                  <li>
                    ⚠ Upload supporting documents
                  </li>

                  <li>
                    ✓ Strengthen financial evidence
                  </li>


                  <li>
                    ✓ Review travel history
                  </li>


                  </>

                )
              }


            </ul>



          </div>








          {/* Actions */}


          <div className="mt-8 flex flex-col gap-4 md:flex-row justify-center">


            <button

              onClick={() =>
                navigate("/documents", {
                  state: {
                    formData,
                    applicationId: id
                  }
                })
              }

              className="
              rounded-lg
              bg-blue-500
              px-8
              py-3
              font-semibold
              hover:bg-blue-400
              transition
              "

            >
              Review Documents
            </button>





            <button

              onClick={() => navigate("/check")}

              className="
              rounded-lg
              border
              border-white/20
              px-8
              py-3
              font-semibold
              hover:bg-white/10
              transition
              "

            >

              New Assessment

            </button>


          </div>





        </div>


      </div>


    </main>

  )

}




function Info(
  {
    label,
    value
  }:{
    label:string,
    value?:string
  }
){


  return (

    <div>

      <p className="text-white/50">
        {label}
      </p>


      <p>
        {value || "Not provided"}
      </p>


    </div>

  )

}



export default ApplicantDashboard
