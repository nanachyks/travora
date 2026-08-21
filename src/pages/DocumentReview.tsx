import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"

import { buildMissingRequiredSummary } from "@/lib/visaScore"
import { analyzeWithAI } from "@/lib/openrouter"
import { saveDocumentAnalysis } from "@/lib/documents"
import { formatCurrency } from "@/lib/currency"
import { getVisaRequirementProfile } from "@/lib/visaRequirements"
import { fenceDocument } from "@/lib/documentFence"
import { validateUpload } from "@/lib/fileValidation"
import { FileText, Upload } from "lucide-react"
import { useDocumentMeta } from "@/lib/useDocumentMeta"



function DocumentReview() {
  useDocumentMeta({
    title: "Document review",
    description:
      "Upload your passport, bank statements, and supporting letters. Travora reads the document content, not just the file name.",
    canonicalPath: "/documents",
  })



  const navigate = useNavigate()
  const location = useLocation()


  const applicantProfile =
    location.state?.formData || {}

  const applicationId: string | undefined =
    location.state?.applicationId



  // Gated on DEV so it never reaches production. These payloads carry the
  // most sensitive data the product touches — passport numbers, bank
  // balances, income, and prior visa refusals — and the browser console is
  // readable by anyone with the device, by any extension, and by any
  // session-replay tool. import.meta.env.DEV is a build-time literal, so
  // esbuild eliminates the whole block from the production bundle.
  if (import.meta.env.DEV) {
    console.log("DOCUMENT REVIEW PROFILE:", applicantProfile)
  }



  const [files,setFiles] =
    useState<File[]>([])



  const [isAnalyzing,setIsAnalyzing] =
    useState(false)


  const [progressLabel, setProgressLabel] =
    useState("")




  const requiredDocuments =
    getVisaRequirementProfile(applicantProfile.visaType, applicantProfile.destination)
      .documentChecklist





  async function handleFileChange(
    e:React.ChangeEvent<HTMLInputElement>
  ){


    if(!e.target.files)
      return



    const selectedFiles =
      Array.from(e.target.files)



    // Content-sniffed, not extension-trusted: these files are handed to
    // pdf.js, and `accept` plus File.type are both caller-controlled. See
    // fileValidation.ts.
    const checked = await Promise.all(
      selectedFiles.map(async (file) => ({
        file,
        result: await validateUpload(file),
      }))
    )

    const rejected = checked.filter((c) => !c.result.ok)

    if (rejected.length > 0) {
      alert(
        rejected
          .map((c) => (c.result.ok ? "" : c.result.reason))
          .join("\n")
      )
    }

    const validFiles = checked.filter((c) => c.result.ok).map((c) => c.file)




    setFiles(prev=>{


      const combined = [

        ...prev,
        ...validFiles

      ]



      return combined.filter(

        (file,index,self)=>

          index === self.findIndex(

            item =>

            item.name === file.name &&
            item.size === file.size

          )

      )


    })


  }







  function removeFile(index:number){

    setFiles(prev=>

      prev.filter(
        (_,i)=>i!==index
      )

    )

  }








  async function handleAnalyze(){


    setIsAnalyzing(true)
    setProgressLabel("Starting document reader...")



    try{


      const basicResult =
        buildMissingRequiredSummary(requiredDocuments, files)




      const extractedDocuments:string[] = []


      // Imported here rather than at module scope: pdf.js needs DOM APIs the
      // moment it loads, and this keeps it out of the initial bundle for
      // anyone who never uploads a document.
      const { createOcrWorker, readDocument } = await import("@/lib/documentReader")

      const ocrWorker =
        await createOcrWorker()


      try{

      for(let fileIndex = 0; fileIndex < files.length; fileIndex++){

        const file = files[fileIndex]

        const text =
          await readDocument(
            file,
            ocrWorker,
            ({ page, totalPages }) => {
              setProgressLabel(
                `Reading ${file.name} (file ${fileIndex + 1} of ${files.length}, page ${page} of ${totalPages})...`
              )
            }
          )



        if (import.meta.env.DEV) {
          console.log("EXTRACTED:", file.name, text)
        }



        // Fenced rather than interpolated raw: this text came out of a file
        // the applicant supplied and lands in the same message as our own
        // instructions. See documentFence.ts.
        extractedDocuments.push(
          fenceDocument(extractedDocuments.length + 1, file.name, text)
        )


      }

      } finally {

        await ocrWorker.terminate()

      }


      setProgressLabel("Analyzing with Travora AI...")



      const documentSummary = `

UPLOADED FILES:

${files.map(file=>file.name).join(", ")}


MISSING CHECKLIST DOCUMENTS:

${
basicResult.missing.join(", ")
||
"None"
}


TOTAL FILES:

${files.length}

`





      const fullAnalysis = `


APPLICANT PROFILE:


Nationality:
${applicantProfile.nationality || "Not provided"}


Destination:
${applicantProfile.destination || "Not provided"}


Visa Type:
${applicantProfile.visaType || "Not provided"}


Purpose:
${applicantProfile.purpose || "Not provided"}


Duration:
${applicantProfile.duration || "Not provided"}


Employment:
${applicantProfile.employment || "Not provided"}


Occupation:
${applicantProfile.occupation || "Not provided"}


Income:
${
  applicantProfile.monthlyIncome && applicantProfile.currency
    ? formatCurrency(applicantProfile.monthlyIncome, applicantProfile.currency)
    : "Not provided"
}


Available Funds:
${
  applicantProfile.availableFunds && applicantProfile.currency
    ? formatCurrency(applicantProfile.availableFunds, applicantProfile.currency)
    : "Not provided"
}


Travel History:
${applicantProfile.travelHistory || "Not provided"}


Visa Refusal:
${applicantProfile.visaRefusal || "Not provided"}




DOCUMENT ANALYSIS RULES:


Identify documents using OCR content.

Never depend on filenames.

Users may upload:

passport123.pdf

scan001.pdf

randomfile.pdf


The content determines the document type.



Classify documents:

Passport

Visa Application Form

Bank Statement

Employment Letter

Business Registration

Admission Letter

Academic Transcript

Hotel Reservation

Flight Reservation

Invitation Letter

Previous Visa

Unknown Document



IMPORTANT:

A document called:

"Branch Code.pdf"

can be a Bank Statement if OCR contains:

- bank name
- account number
- transactions
- balance
- deposits
- withdrawals
- statement period



REQUIRED DOCUMENT CHECKLIST FOR THIS VISA TYPE (${applicantProfile.visaType || "Visitor Visa"}):

${requiredDocuments.map((doc: string) => `- ${doc}`).join("\n")}

Only use documents from this list when populating "missingDocuments" and "checklist" in your response.



APPLICATION SUMMARY:

${documentSummary}




DOCUMENT CONTENT:


${extractedDocuments.join("\n\n")}


`





      if (import.meta.env.DEV) {
        console.log("TRAVORA AI INPUT:", fullAnalysis)
      }





      const aiResult =
        await analyzeWithAI(
          fullAnalysis,
          requiredDocuments,
          applicationId
        )



      try {

        await saveDocumentAnalysis({
          applicationId,
          files,
          aiResult,
        })

      } catch (persistError) {

        // Never let a save failure block showing the user their result.
        console.error(
          "Failed to persist document analysis:",
          persistError
        )

      }



      if (import.meta.env.DEV) {
        console.log("TRAVORA RESULT:", aiResult)
      }






      navigate(
          "/document-result",
          {
            state:{
              analysis:aiResult,
              files,
              uploadedFilesCount:
                files.length,
              formData: applicantProfile,
              applicationId
            }
          }
        )



    }

    catch(error){


      console.error(
        "TRAVORA ERROR:",
        error
      )



      navigate(

        "/document-result",

        {

          state:{


            analysis:{


              score:0,

              riskLevel:"Unknown",

              summary:
              "Unable to analyze documents.",


              documentsReviewed:[],


              extractedInformation:{},


              strengths:[],


              issues:[
                "Analysis failed."
              ],


              recommendations:[
                "Please try again."
              ],


              checklist:[],


              nextSteps:[]

            },


            files,

            applicantProfile,


            uploadedFilesCount:
              files.length,

            applicationId


          }

        }

      )


    }


    finally{

      setIsAnalyzing(false)
      setProgressLabel("")

    }


  }







  return (

<main className="
min-h-screen
bg-background
px-6
py-20
text-foreground
">


<div className="
mx-auto
max-w-5xl
">


<div className="
rounded-2xl
border
border-border
bg-card
p-6
sm:p-8
">


<h1 className="text-3xl font-bold">

Document Review

</h1>


<p className="mt-2 text-muted-foreground">

Upload your visa documents.
Travora AI identifies them from the document content.

</p>




<div className="
mt-8
overflow-hidden
rounded-2xl
border-2
border-dashed
border-input
bg-secondary
p-6
sm:p-10
">


{/* The native file input sizes itself to the selected filename, which
    overflows the dashed container on narrow screens. It is visually
    hidden and driven by the label below instead; selected files are
    listed underneath, where long names truncate cleanly. */}
<input

id="document-upload"

type="file"

multiple

accept=".pdf,.jpg,.jpeg,.png"

onChange={handleFileChange}

className="sr-only"

/>


<label

htmlFor="document-upload"

className="
inline-flex
min-h-11
cursor-pointer
items-center
justify-center
gap-2
rounded-full
bg-primary
px-5
text-sm
font-semibold
text-primary-foreground
transition-all
active:translate-y-px
"

>

<Upload className="size-4 shrink-0" aria-hidden />
Choose files

</label>


<p className="
mt-4
text-sm
text-muted-foreground
">

Files can have any name.
Maximum file size: 15MB.

</p>



{
files.map((file,index)=>(

<div
key={index}
className="
mt-4
flex
items-center
justify-between
gap-3
rounded-xl
border
border-border
bg-card
p-3
"
>

<span className="min-w-0 flex-1 truncate text-sm" title={file.name}>

{file.name}

</span>


<button

type="button"

onClick={()=>
removeFile(index)
}

className="
min-h-11
shrink-0
px-2
text-sm
text-destructive
"

>

Remove

</button>


</div>

))

}


</div>





<div className="mt-8">

<h2 className="text-xl font-semibold">

Required Documents Guide

</h2>


<div className="
mt-4
grid
gap-4
md:grid-cols-2
">


{
requiredDocuments.map(doc=>(

<div

key={doc}

className="
flex
items-center
gap-2.5
rounded-2xl
bg-secondary
p-5
"

>

<FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
<span>{doc}</span>

</div>


))

}


</div>


</div>





<button

onClick={handleAnalyze}

disabled={
!files.length ||
isAnalyzing
}


className="
mt-10
rounded-2xl
bg-primary
px-8
py-3
font-semibold
text-primary-foreground
disabled:opacity-50
"

>

{

isAnalyzing

?

"Reading Documents..."

:

"Analyze Documents"

}


</button>


{
isAnalyzing &&
progressLabel &&
(
<p className="mt-4 text-sm text-muted-foreground">
{progressLabel}
</p>
)
}


</div>


</div>


</main>


)


}



export default DocumentReview
