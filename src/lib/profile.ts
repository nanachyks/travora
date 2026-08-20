import { supabase } from "@/lib/supabaseClient"

export type Profile = {
  id: string
  full_name: string | null
  country_of_residence: string | null
  created_at: string
  updated_at: string
}

export async function getProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error("Not signed in.")

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, country_of_residence, created_at, updated_at")
    .eq("id", user.id)
    .single()

  if (error) throw error

  return data as Profile
}

export async function updateProfile(input: {
  fullName?: string
  countryOfResidence?: string
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error("Not signed in.")

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName,
      country_of_residence: input.countryOfResidence,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)

  if (error) throw error
}
