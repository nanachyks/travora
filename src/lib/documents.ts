import { supabase } from "@/lib/supabaseClient"
import { uploadDocumentFile } from "@/lib/storage"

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
 * type, when available, and the file itself uploaded to private storage
 * so it can be viewed again later), plus one `document_analyses` row for
 * the whole batch's result, linked to the application when we have one.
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

  const documentRows = await Promise.all(
    files.map(async (file) => {
      const match = reviewed.find((entry) => entry.fileName === file.name)

      let storagePath: string | null = null

      try {
        storagePath = await uploadDocumentFile(file)
      } catch (uploadError) {
        // Don't let a storage hiccup block saving the analysis itself —
        // the file just won't be viewable again later.
        console.error(`Failed to upload ${file.name}:`, uploadError)
      }

      return {
        application_id: applicationId ?? null,
        user_id: user.id,
        file_name: file.name,
        document_type: match?.documentType ?? null,
        storage_path: storagePath,
      }
    })
  )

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

export type StoredDocument = {
  id: string
  file_name: string
  storage_path: string | null
  document_type: string | null
  created_at: string
}

/** Lists previously uploaded documents for an application, most recent first. */
export async function listDocuments(applicationId: string): Promise<StoredDocument[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("id, file_name, storage_path, document_type, created_at")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false })

  if (error) throw error

  return data ?? []
}
