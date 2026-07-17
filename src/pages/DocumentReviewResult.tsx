import { useLocation, useNavigate } from "react-router-dom"


function DocumentReviewResult() {

  const location = useLocation()
  const navigate = useNavigate()


  const result = location.state?.result
  const files = location.state?.files || []


  return (
    <main className="min-h-screen bg-black px-6 py-20 text-white">

      <div className="mx-auto max-w-4xl">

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


          <h1 className="text-3xl font-bold">
            Document Review Report
          </h1>


          <p className="mt-2 text-white/60">
            Travora analyzed your uploaded documents and identified areas
            that may require attention.
          </p>





          {/* Uploaded Count */}

          <div
            className="
            mt-8
            rounded-xl
            border
            border-white/10
            bg-black/20
            p-6
            text-center
            "
          >

            <p className="text-white/60">
              Documents Uploaded
            </p>


            <h2 className="mt-3 text-5xl font-bold text-blue-400">
              {result?.documentCount || files.length}
            </h2>


          </div>







          <div className="mt-8 grid gap-6 md:grid-cols-2">



            {/* Required */}

            <div className="rounded-xl border border-white/10 p-5">


              <h3 className="font-semibold">
                ⚠ Required Documents
              </h3>



              <ul className="mt-3 space-y-2 text-sm text-white/70">


                {
                  result?.missingRequired?.length > 0 ? (

                    result.missingRequired.map(
                      (item:string,index:number)=>(
                        <li key={index}>
                          • Missing {item}
                        </li>
                      )
                    )

                  ) : (

                    <li>
                      ✓ All required documents uploaded
                    </li>

                  )
                }


              </ul>


            </div>







            {/* Recommended */}

            <div className="rounded-xl border border-white/10 p-5">


              <h3 className="font-semibold">
                📌 Recommended Supporting Documents
              </h3>



              <ul className="mt-3 space-y-2 text-sm text-white/70">


                {
                  result?.missingRecommended?.length > 0 ? (

                    result.missingRecommended.map(
                      (item:string,index:number)=>(
                        <li key={index}>
                          • Consider adding {item}
                        </li>
                      )
                    )

                  ) : (

                    <li>
                      ✓ Strong supporting documents provided
                    </li>

                  )
                }


              </ul>


            </div>


          </div>







          {/* Optional Documents */}

          <div className="mt-8 rounded-xl border border-white/10 p-5">


            <h3 className="font-semibold">
              📂 Optional Supporting Documents
            </h3>



            <ul className="mt-3 space-y-2 text-sm text-white/70">


              {
                result?.optionalDocuments?.map(
                  (item:string,index:number)=>(
                    <li key={index}>
                      • {item}
                    </li>
                  )
                )
              }


            </ul>


          </div>







          {/* Recommendations */}

          <div className="mt-8 rounded-xl border border-white/10 p-5">


            <h3 className="font-semibold">
              💡 Recommendations
            </h3>



            <ul className="mt-3 space-y-2 text-sm text-white/70">


              {
                result?.recommendations?.map(
                  (item:string,index:number)=>(
                    <li key={index}>
                      • {item}
                    </li>
                  )
                )
              }


            </ul>


          </div>








          {/* Back To Application */}

          <div className="mt-8 flex justify-center">


            <button

              onClick={() =>
                navigate("/application/1", {
                  state: {
                    documentsCompleted: files.length
                  }
                })
              }


              className="
              cursor-pointer
              rounded-lg
              bg-blue-500
              px-8
              py-3
              font-semibold
              text-white
              transition-transform
              duration-200
              hover:scale-105
              hover:bg-blue-400
              "

            >

              Back To Application

            </button>


          </div>




        </div>

      </div>

    </main>
  )
}


export default DocumentReviewResult