import * as pdfjsLib from "pdfjs-dist"
import Tesseract from "tesseract.js"

import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url"


pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc



export async function readDocument(file: File) {

  try {

    console.log(
      "START READING:",
      file.name
    )


    // IMAGE FILES

    if(file.type.startsWith("image")){


      console.log(
        "IMAGE DETECTED"
      )


      const result =
        await Tesseract.recognize(
          file,
          "eng",
          {
            logger:(info)=>{
              console.log(
                "OCR:",
                info
              )
            }
          }
        )


      console.log(
        "IMAGE TEXT:",
        result.data.text
      )


      return result.data.text

    }




    // PDF FILES

    if(file.type === "application/pdf"){


      console.log(
        "PDF DETECTED"
      )


      const data =
        await file.arrayBuffer()



      const pdf =
        await pdfjsLib.getDocument({
          data
        }).promise



      console.log(
        "PDF LOADED:",
        pdf.numPages
      )



      let text = ""



      for(
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
      ){


        console.log(
          "READING PAGE:",
          pageNumber
        )


        const page =
          await pdf.getPage(
            pageNumber
          )



        const viewport =
          page.getViewport({
            scale:5
          })



        const canvas =
          document.createElement(
            "canvas"
          )


        const context =
          canvas.getContext(
            "2d"
          )



        if(!context){
          continue
        }



        canvas.width =
          viewport.width


        canvas.height =
          viewport.height



        await page.render({

          canvas,

          canvasContext:
            context,

          viewport

        }).promise




        const image =
          canvas.toDataURL(
            "image/png"
          )



        console.log(
          "RUNNING OCR"
        )



        const result =
          await Tesseract.recognize(
            image,
            "eng",
            {
              logger:(info)=>{
                console.log(
                  "OCR:",
                  info
                )
              }
            }
          )



        console.log(
          "PAGE TEXT:",
          result.data.text
        )


        text += result.data.text

      }



      console.log(
        "FINAL TEXT:",
        text
      )


      return text

    }



    console.log(
      "UNKNOWN FILE TYPE:",
      file.type
    )


    return ""

  }


  catch(error){

    console.error(
      "DOCUMENT READER ERROR:",
      error
    )


    return ""

  }

}