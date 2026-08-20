import * as pdfjsLib from "pdfjs-dist"
import { createWorker, type Worker } from "tesseract.js"

import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url"

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc

// 2x is enough resolution for OCR accuracy. The previous 5x scale produced
// multi-thousand-pixel canvases per page, which made Tesseract dramatically
// slower with no real accuracy benefit.
const PDF_RENDER_SCALE = 2

export type ReadProgress = {
  page: number
  totalPages: number
}

/**
 * Creates a single OCR worker, meant to be reused across every file/page in
 * a batch via readDocument. Reusing one worker avoids reloading the
 * Tesseract engine and English language data on every call, which otherwise
 * adds several seconds per document.
 */
export function createOcrWorker(): Promise<Worker> {
  return createWorker("eng")
}

export async function readDocument(
  file: File,
  worker: Worker,
  onProgress?: (progress: ReadProgress) => void
): Promise<string> {
  try {
    if (file.type.startsWith("image")) {
      onProgress?.({ page: 1, totalPages: 1 })
      const { data } = await worker.recognize(file)
      return data.text
    }

    if (file.type === "application/pdf") {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

      let text = ""

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        onProgress?.({ page: pageNumber, totalPages: pdf.numPages })

        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale: PDF_RENDER_SCALE })

        const canvas = document.createElement("canvas")
        const context = canvas.getContext("2d")
        if (!context) continue

        canvas.width = viewport.width
        canvas.height = viewport.height

        await page.render({ canvas, canvasContext: context, viewport }).promise

        const image = canvas.toDataURL("image/png")
        const { data } = await worker.recognize(image)

        text += data.text
      }

      return text
    }

    return ""
  } catch (error) {
    console.error("Document reader error:", error)
    return ""
  }
}
