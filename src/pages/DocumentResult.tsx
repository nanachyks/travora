import { useState, type ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { formatCurrency } from "@/lib/currency"
import { getVisaRequirementProfile } from "@/lib/visaRequirements"
import { downloadVisaReportPdf } from "@/lib/reportPdf"
import { useDocumentMeta } from "@/lib/useDocumentMeta"

// The analysis arrives through router state, so it is untyped at the
// boundary. Every field is optional because it comes from an AI response.
type DocumentsReviewedEntry = {
  fileName?: string
  documentType?: string
  confidence?: string
}


function DocumentResult() {
  useDocumentMeta({
    title: "Document review results",
  })



  const [isDownloading, setIsDownloading] = useState(false)


  const location = useLocation()
  const navigate = useNavigate()



  const analysis =
    location.state?.analysis || {}



  const formData =
    location.state?.formData || {}

  const applicationId: string | undefined =
    location.state?.applicationId

  const score =
    analysis.score ?? 0

    const profileScore =
  analysis.profileScore ?? 0

    const documentScore =
      analysis.documentScore ?? 0

    const consistencyChecks =
      analysis.consistencyChecks || []


  const riskLevel =
    analysis.riskLevel || "Unknown"



  const summary =
    analysis.summary ||
    "No summary available."



  const documentsReviewed =
    analysis.documentsReviewed || []



  const extractedInformation =
    analysis.extractedInformation || {}



  const strengths =
    analysis.strengths || []



  const issues =
    analysis.issues || []



  const missingDocuments =
    analysis.missingDocuments || []



  const recommendations =
    analysis.recommendations || []

  const requiredDocuments =
    getVisaRequirementProfile(formData.visaType, formData.destination).documentChecklist


// documentType is filtered rather than assumed: an AI response missing it
// would otherwise throw here and blank the whole result page.
const detectedDocumentTypes: string[] =
documentsReviewed
  .map(
    (doc:DocumentsReviewedEntry)=>
      doc.documentType?.toLowerCase()
  )
  .filter(
    (type:string|undefined): type is string =>
      !!type
  )



function normalizeDocName(value: string) {
  return value.toLowerCase().replace(/[^a-z]/g, "")
}



function checkDocument(
  documentName:string
){

  const name =
    normalizeDocName(documentName)


  return detectedDocumentTypes.some(
    (doc:string) => {

      const normalizedDoc =
        normalizeDocName(doc)

      return (
        name.includes(normalizedDoc) ||
        normalizedDoc.includes(name)
      )

    }
  )

}

  const completedDocuments =
    requiredDocuments.filter(
     (doc: string) =>
    checkDocument(doc)
    ).length



  const documentProgress =
    Math.round(
      (completedDocuments / requiredDocuments.length) * 100
    )

  const riskColor =
    riskLevel.toLowerCase() === "low"
      ? "bg-accent text-score-strong-foreground"
      : riskLevel.toLowerCase() === "high"
        ? "bg-destructive text-white"
        : "bg-score-warning text-score-warning-foreground"

  const incomeLabel =
    formData.monthlyIncome && formData.currency
      ? formatCurrency(formData.monthlyIncome, formData.currency)
      : undefined

  const availableFundsLabel =
    formData.availableFunds && formData.currency
      ? formatCurrency(formData.availableFunds, formData.currency)
      : undefined

  async function handleDownload() {
    setIsDownloading(true)

    try {
      await downloadVisaReportPdf({
        destination: formData.destination,
        visaType: formData.visaType,
        purpose: formData.purpose,
        duration: formData.duration,
        employment: formData.employment,
        occupation: formData.occupation,
        income: incomeLabel,
        availableFunds: availableFundsLabel,

        score,
        documentProgress,
        profileScore,
        documentScore,
        completedDocuments,
        totalRequiredDocuments: requiredDocuments.length,

        summary,
        riskLevel,

        documentsReviewed,
        extractedInformation,

        strengths,
        issues,
        consistencyChecks,
        missingDocuments,
        recommendations,

        requiredDocuments: requiredDocuments.map((document: string) => ({
          name: document,
          complete: checkDocument(document),
        })),
      })
    } catch (error) {
      console.error("Failed to generate report PDF:", error)
      alert("Couldn't generate the PDF report. Please try again.")
    } finally {
      setIsDownloading(false)
    }
  }





return (

<main
className="
min-h-screen
bg-background
px-6
py-20
text-foreground
"
>


<div
className="
mx-auto
max-w-5xl
"
>


<h1 className="text-4xl font-bold">

Travora AI Visa Review Report

</h1>



<p className="
mt-3
text-muted-foreground
">

AI analysis of your visa application documents.

</p>



{/* SCORE */}

{/* SCORE */}

<Card title="Visa Readiness Overview">


<div
className="
grid
gap-6
sm:grid-cols-2
lg:grid-cols-4
">


{/* AI SCORE */}

<div
className="
rounded-2xl
bg-secondary
p-6
text-center
"
>

<p className="text-muted-foreground">

AI Visa Readiness Score

</p>


<h2
className="
mt-3
text-5xl
font-bold
text-score-strong
"
>

{score}%

</h2>


<p className="
mt-3
text-sm
text-muted-foreground
">

Document preparation quality.
Not a visa approval prediction.

</p>


</div>





{/* DOCUMENT COMPLETION */}

<div
className="
rounded-2xl
bg-secondary
p-6
text-center
"
>

<p className="text-muted-foreground">

Document Completion

</p>


<h2
className="
mt-3
text-5xl
font-bold
text-score-strong
"
>

{documentProgress}%

</h2>


<p
className="
mt-3
text-sm
text-muted-foreground
"
>

{completedDocuments}/{requiredDocuments.length} required documents detected

</p>


</div>






{/* PROFILE STRENGTH */}

<div
className="
rounded-2xl
bg-secondary
p-6
text-center
"
>

<p className="text-muted-foreground">

Profile Strength

</p>


<h2
className="
mt-3
text-5xl
font-bold
text-accent-foreground
"
>

{profileScore}%

</h2>


<p
className="
mt-3
text-sm
text-muted-foreground
"
>

Applicant profile quality

</p>


</div>







{/* DOCUMENT READINESS */}

<div
className="
rounded-2xl
bg-secondary
p-6
text-center
"
>

<p className="text-muted-foreground">

Document Readiness

</p>


<h2
className="
mt-3
text-5xl
font-bold
text-score-medium
"
>

{documentScore}%

</h2>


<p
className="
mt-3
text-sm
text-muted-foreground
"
>

Evidence quality assessment

</p>


</div>



</div>


</Card>


{/* APPLICANT PROFILE */}


<Card title="Applicant Profile">


<div
className="
grid
gap-4
md:grid-cols-2
"
>


<Info
title="Destination"
value={formData.destination}
/>


<Info
title="Visa Type"
value={formData.visaType}
/>


<Info
title="Purpose"
value={formData.purpose}
/>


<Info
title="Duration"
value={formData.duration}
/>


<Info
title="Employment"
value={formData.employment}
/>


<Info
title="Occupation"
value={formData.occupation}
/>


<Info
title="Income"
value={incomeLabel}
/>


<Info
title="Available Funds"
value={availableFundsLabel}
/>


</div>


</Card>









<Card title="Application Summary">


<p className="text-muted-foreground">

{summary}

</p>


<p className="mt-4 flex items-center gap-2">

Risk Level:

<span
className={`rounded-full px-3 py-1 text-sm font-semibold ${riskColor}`}
>

{riskLevel}

</span>

</p>


</Card>









<Card title="AI Document Detection">


{

documentsReviewed.length > 0 ?


documentsReviewed.map(
(
doc:DocumentsReviewedEntry,
index:number
)=>(


<div
key={index}
className="
mt-4
rounded-2xl
bg-secondary
p-4
"
>


<p className="font-semibold break-words">

{doc.fileName}

</p>



<p className="mt-2 text-muted-foreground">

Detected:
{" "}
{doc.documentType}

</p>



<p className="text-muted-foreground">

Confidence:
{" "}
{doc.confidence}

</p>



</div>


)


)


:


<p className="text-muted-foreground">

No documents detected.

</p>


}


</Card>









<Card title="Extracted Applicant Information">


<div
className="
grid
gap-4
md:grid-cols-2
"
>


<Info title="Name" value={extractedInformation.name}/>

<Info title="Nationality" value={extractedInformation.nationality}/>

<Info title="Document Number" value={extractedInformation.documentNumber}/>

<Info title="Date of Birth" value={extractedInformation.dateOfBirth}/>

<Info title="Expiry Date" value={extractedInformation.expiryDate}/>

<Info title="Other Details" value={extractedInformation.otherDetails}/>


</div>


</Card>









<Card title="Application Strengths">

<List items={strengths}/>

</Card>




<Card title="Issues & Risks">

<List items={issues}/>

</Card>


<Card title="Consistency Check">

{
consistencyChecks.length > 0

?

<List items={consistencyChecks} />

:

<p className="text-score-strong">
No inconsistencies detected.
</p>

}

</Card>


<Card title="Missing Documents">

<List items={missingDocuments}/>

</Card>






<Card title="Recommendations">

<List items={recommendations}/>

</Card>



{

requiredDocuments.map(
(document,index)=>(

<div
key={index}
className="
flex
justify-between
border-b
border-border
py-3
"
>

<span>

{document}

</span>


<span
className={
checkDocument(document)

?

"text-score-strong font-semibold"

:

"text-destructive font-semibold"

}
>

{
checkDocument(document)

?

"Complete"

:

"Missing"

}

</span>


</div>

)

)

}








<div
className="
mt-10
flex
gap-4
justify-center
"
>


<button

onClick={()=>
navigate("/documents")
}

className="
rounded-2xl
border
border-input
bg-card
px-6
py-3
"

>

Review Another Application

</button>



<button

onClick={handleDownload}

disabled={isDownloading}

className="
rounded-2xl
border
border-input
bg-card
px-6
py-3
disabled:opacity-50
"

>

{
isDownloading
?
"Preparing PDF..."
:
"Download Report"
}

</button>



{
applicationId && (

<button

onClick={()=>
navigate(`/application/${applicationId}`)
}

className="
rounded-2xl
border
border-input
bg-card
px-6
py-3
"

>

Back to Application

</button>

)
}



<button

onClick={()=>
navigate("/")
}

className="
rounded-2xl
bg-primary
px-6
py-3
text-primary-foreground
"

>

Start New Check

</button>


</div>



</div>

</main>

)

}








function Card(
{
title,
children
}:{
title:string
children:ReactNode
}
){

return (

<section
className="
mt-8
rounded-2xl
border
border-border
bg-card
p-6
"
>

<div className="mb-4 flex items-center gap-2">
<span className="h-3.5 w-1 rounded-full bg-primary" />
<h2 className="text-xl font-semibold">
{title}
</h2>
</div>


{children}


</section>

)

}







function List(
{
items
}:{
items:string[]
}
){

if(!items.length)

return (

<p className="text-muted-foreground">

None detected.

</p>

)



return (

<ul className="
space-y-3
text-muted-foreground
">

{

items.map(
(item,index)=>(

<li key={index}>

• {item}

</li>

)

)

}

</ul>

)

}







function Info(
{
title,
value
}:{
title:string
value?:string
}
){

return (

<div
className="
rounded-2xl
bg-secondary
p-4
"
>

<p className="text-sm text-muted-foreground">

{title}

</p>


<p className="mt-2">

{value || "Not available"}

</p>


</div>

)

}



export default DocumentResult
