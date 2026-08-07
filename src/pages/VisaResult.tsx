import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { generateVisaAnalysis } from "@/lib/visaAnalysis"
import { useAuth } from "@/context/AuthContext"
import { saveApplication, savePendingApplication } from "@/lib/applications"

function VisaResult() {

  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)


  const score = location.state?.score || 0


  const formData = location.state?.formData || {
    destination: "Not selected",
    visaType: "Not selected",
    purpose: "Not selected",
    duration: "Not selected",
  }


  const analysis = generateVisaAnalysis(formData)

  const tierTextColor =
    score >= 80 ? "text-score-strong" : score >= 50 ? "text-score-medium" : "text-destructive"



  return (
    <main className="min-h-screen bg-background px-6 py-20 text-foreground">

      <div className="mx-auto max-w-4xl">

        <div className="
          rounded-3xl
          border
          border-border
          bg-card
          p-6
          sm:p-8
        ">


          <h1 className="text-3xl font-black">
            Your Travora Visa Assessment
          </h1>


          <p className="mt-2 text-muted-foreground">
            Based on your travel profile and application information.
          </p>




          {/* Score */}

          <div className="
            mt-8
            rounded-3xl
            bg-secondary
            p-6
            text-center
          ">


            <p className="text-sm text-muted-foreground">
              Estimated Application Strength
            </p>


            <h2 className={`mt-3 text-6xl font-black ${tierTextColor}`}>
              {score}%
            </h2>



            <p className={`mt-3 font-semibold ${tierTextColor}`}>

              {
                score >= 80
                  ? "Strong Application Potential"
                  : score >= 50
                  ? "Good Foundation - Some Improvements Needed"
                  : "Needs Improvement Before Applying"
              }

            </p>


          </div>






          {/* Strengths + Risks */}

          <div className="mt-8 grid gap-6 sm:grid-cols-2">


            <div className="
              rounded-3xl
              bg-secondary
              p-5
            ">


              <h3 className="font-semibold">
                ✅ Strengths
              </h3>



              <ul className="
                mt-3
                space-y-2
                text-sm
                text-muted-foreground
              ">


                {
                  analysis.strengths.length > 0 ? (

                    analysis.strengths.map(
                      (item:string,index:number)=>(
                        <li key={index}>
                          ✓ {item}
                        </li>
                      )
                    )

                  ) : (

                    <li>
                      No major strengths identified yet.
                    </li>

                  )
                }


              </ul>


            </div>





            <div className="
              rounded-3xl
              bg-secondary
              p-5
            ">


              <h3 className="font-semibold">
                ⚠ Areas To Improve
              </h3>



              <ul className="
                mt-3
                space-y-2
                text-sm
                text-muted-foreground
              ">


                {
                  analysis.risks.length > 0 ? (

                    analysis.risks.map(
                      (item:string,index:number)=>(
                        <li key={index}>
                          ⚠ {item}
                        </li>
                      )
                    )

                  ) : (

                    <li>
                      No major risks identified.
                    </li>

                  )
                }


              </ul>


            </div>


          </div>







          {/* Recommendations */}

          <div className="
            mt-8
            rounded-3xl
            bg-secondary
            p-5
          ">


            <h3 className="font-semibold">
              📌 Recommendations
            </h3>



            <ul className="
              mt-3
              space-y-2
              text-sm
              text-muted-foreground
            ">


              {
                analysis.recommendations.length > 0 ? (

                  analysis.recommendations.map(
                    (item:string,index:number)=>(
                      <li key={index}>
                        • {item}
                      </li>
                    )
                  )

                ) : (

                  <li>
                    Continue preparing your supporting documents.
                  </li>

                )
              }


            </ul>


          </div>






          {/* Dashboard Button */}

          <div className="mt-8 flex justify-center">


            <button

              disabled={saving}

              onClick={async () => {

                if (!user) {
                  savePendingApplication({ formData, score })
                  navigate("/register", {
                    state: { from: "/result" },
                  })
                  return
                }

                setSaving(true)

                try {
                  const applicationId = await saveApplication({ formData, score })

                  navigate(`/application/${applicationId}`, {
                    state: { score, formData, analysis },
                  })
                } catch (error) {
                  console.error("Failed to save application:", error)
                  setSaving(false)
                }
              }}


              className="
              cursor-pointer
              rounded-3xl
              bg-primary
              px-8
              py-3
              font-semibold
              text-primary-foreground
              transition-transform
              duration-200
              hover:scale-105
              hover:bg-primary/90
              disabled:opacity-60
              "

            >

              {saving ? "Saving..." : user ? "View My Application" : "Save & View My Application"}

            </button>


          </div>



        </div>


      </div>


    </main>
  )
}


export default VisaResult
