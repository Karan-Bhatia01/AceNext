import type { Session } from '@supabase/supabase-js'
import { useOutletContext } from 'react-router-dom'
import { api, type Profile } from '../../lib/api'

/**
 * Loads the user's profile. On the first visit after sign-up it also saves the name and
 * terms acceptance that were sent along with the account.
 */
export async function loadProfile(session: Session): Promise<Profile> {
  const signUpDetails = session.user.user_metadata
  let profile = await api<Profile>('/me')

  if (!profile.full_name && signUpDetails.full_name) {
    profile = await api<Profile>('/me', {
      method: 'PATCH',
      body: JSON.stringify({ full_name: signUpDetails.full_name }),
    })
  }
  if (!profile.terms_accepted_at && signUpDetails.accepted_terms) {
    profile = await api<Profile>('/me/accept-terms', { method: 'POST' })
  }
  return profile
}

export type AppContext = { profile: Profile; setProfile: (profile: Profile) => void }

/** The signed-in user's profile, shared by every page inside the app layout. */
export function useAppContext() {
  return useOutletContext<AppContext>()
}

export function firstName(profile: Profile): string {
  return profile.full_name?.split(' ')[0] || profile.email.split('@')[0]
}
