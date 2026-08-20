import { supabase } from "@/lib/supabaseClient"

const DOCUMENTS_BUCKET = "documents"

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_")
}

/**
 * Uploads a document to the private "documents" storage bucket under a
 * path prefixed with the current user's id, matching the storage RLS
 * policies (users can only read/write their own prefix). Returns the
 * storage path to save alongside the `documents` row.
 */
export async function uploadDocumentFile(file: File): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error("You must be signed in to upload documents.")

  const path = `${user.id}/${Date.now()}-${sanitizeFileName(file.name)}`

  const { error } = await supabase.storage.from(DOCUMENTS_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  })

  if (error) throw error

  return path
}

/** Generates a short-lived signed URL to view/download a previously uploaded document. */
export async function getDocumentSignedUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds)

  if (error) throw error

  return data.signedUrl
}
