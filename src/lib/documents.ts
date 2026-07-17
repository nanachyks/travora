import { supabase } from "@/lib/supabaseClient"

type DocumentsReviewedEntry = {
  fileName?: string
  documentType?: string
  confidence?: string
}

export type SaveDocumentAnalysisInput = {
  applicationId?: string | null
  files: File[]
  aiResult: {
    score?: number
    documentsReviewed?: DocumentsReviewedEntry[]
    [key: string]: unknown
  }
}

/**
 * Persists an uploaded document batch + its AI readiness analysis.
 * One `documents` row per uploaded file (tagged with the AI's detected
 * type, when available), plus one `document_analyses` row for the whole
 * batch's result, linked to the application when we have one.
 *
 * Silently no-ops if the user isn't signed in — document review can be
 * reached without an account, and we don't want that to break the flow.
 */
export async function saveDocumentAnalysis({
  applicationId,
  files,
  aiResult,
}: SaveDocumentAnalysisInput) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return

  const reviewed = aiResult.documentsReviewed ?? []

  const documentRows = files.map((file) => {
    const match = reviewed.find((entry) => entry.fileName === file.name)

    return {
      application_id: applicationId ?? null,
      user_id: user.id,
      file_name: file.name,
      document_type: match?.documentType ?? null,
    }
  })

  if (documentRows.length > 0) {
    const { error: documentsError } = await supabase.from("documents").insert(documentRows)
    if (documentsError) throw documentsError
  }

  const { error: analysisError } = await supabase.from("document_analyses").insert({
    application_id: applicationId ?? null,
    user_id: user.id,
    ai_result: aiResult,
    readiness_score: aiResult.score ?? null,
  })

  if (analysisError) throw analysisError
}

export async function getLatestDocumentAnalysis(applicationId: string) {
  const { data, error } = await supabase
    .from("document_analyses")
    .select("id, ai_result, readiness_score, created_at")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error

  return data
}
