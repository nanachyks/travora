import { createContext } from "react"
import type { Session, User } from "@supabase/supabase-js"

export type AuthContextValue = {
  user: User | null
  session: Session | null
  loading: boolean
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ error: string | null }>
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: string | null }>
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>
}

/**
 * Kept in its own module, apart from both the provider component and the
 * hook, so AuthProvider.tsx exports nothing but a component. A file mixing
 * component and non-component exports breaks React Fast Refresh: editing it
 * forces a full reload and drops the session you were mid-way through
 * testing.
 *
 * Undefined by default rather than a stub, so useAuth can tell "no provider
 * above me" apart from a legitimately empty session.
 */
export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
