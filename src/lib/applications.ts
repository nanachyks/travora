import { supabase } from "@/lib/supabaseClient"

export type SaveApplicationInput = {
  formData: Record<string, unknown>
  score: number
}

/**
 * Persists a completed visa check as an application + its score.
 * Requires an authenticated session (RLS enforces user_id = auth.uid()).
 */
export async function saveApplication({ formData, score }: SaveApplicationInput) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("You must be signed in to save an application.")
  }

  const destination = (formData.destination as string) ?? "Not specified"
  const visaType = (formData.visaType as string) ?? "Not specified"

  const { data: application, error: applicationError } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      destination_country: destination,
      visa_type: visaType,
      status: "scored",
      form_data: formData,
    })
    .select()
    .single()

  if (applicationError) throw applicationError

  const { error: scoreError } = await supabase.from("visa_scores").insert({
    application_id: application.id,
    user_id: user.id,
    score,
    currency: "GHS",
    breakdown: formData,
  })

  if (scoreError) throw scoreError

  return application.id as string
}

export async function listApplications() {
  const { data, error } = await supabase
    .from("applications")
    .select("id, destination_country, visa_type, status, created_at, visa_scores(score, created_at)")
    .order("created_at", { ascending: false })

  if (error) throw error

  return data
}

const PENDING_KEY = "travora_pending_application"

/** Stashes an unsaved visa check result so it can be saved right after the user logs in or registers. */
export function savePendingApplication(input: SaveApplicationInput) {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(input))
}

/** Reads back and clears any pending visa check stashed before an auth redirect. */
export function consumePendingApplication(): SaveApplicationInput | null {
  const raw = sessionStorage.getItem(PENDING_KEY)
  if (!raw) return null

  sessionStorage.removeItem(PENDING_KEY)

  try {
    return JSON.parse(raw) as SaveApplicationInput
  } catch {
    return null
  }
}

export async function getApplication(id: string) {
  const { data, error } = await supabase
    .from("applications")
    .select("id, destination_country, visa_type, status, form_data, created_at, visa_scores(score, breakdown, created_at)")
    .eq("id", id)
    .single()

  if (error) throw error

  return data
}
