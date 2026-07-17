export function analyzeDocuments(files: File[]) {


  const uploadedNames = files.map(
    file => file.name.toLowerCase()
  )



  const missingRequired:string[] = []

  const missingRecommended:string[] = []

  const issues:string[] = []

  const recommendations:string[] = []




  const requiredDocuments = [
    "passport",
    "visa"
  ]



  const recommendedDocuments = [
    "bank",
    "employment"
  ]




  const optionalDocuments = [
    "hotel",
    "flight",
    "invitation",
    "previous"
  ]





  requiredDocuments.forEach(document => {


    const exists = uploadedNames.some(
      fileName =>
        fileName.includes(document)
    )



    if(!exists){

      missingRequired.push(document)

    }


  })






  recommendedDocuments.forEach(document => {


    const exists = uploadedNames.some(
      fileName =>
        fileName.includes(document)
    )



    if(!exists){

      missingRecommended.push(document)

    }


  })







  if(missingRequired.length > 0){


    issues.push(
      "Required visa documents are missing."
    )


    recommendations.push(
      "Upload all required documents before submitting your application."
    )


  }





  if(missingRecommended.length > 0){


    issues.push(
      "Supporting evidence may be incomplete."
    )


    recommendations.push(
      "Add financial and employment documents to strengthen your application."
    )


  }






  if(
    missingRequired.length === 0 &&
    missingRecommended.length === 0
  ){

    recommendations.push(
      "Your document package appears complete for an initial review."
    )

  }





  recommendations.push(
    "Ensure names, dates and personal details are consistent across all documents."
  )






  // MVP scoring system

  let score = 100



  score -= missingRequired.length * 25

  score -= missingRecommended.length * 10



  if(score < 0){

    score = 0

  }







  return {


    score,


    documentCount:
      files.length,


    missingRequired,


    missingRecommended,


    optionalDocuments,


    issues,


    recommendations


  }


}