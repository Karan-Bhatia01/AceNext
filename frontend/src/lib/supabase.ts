import { createClient } from '@supabase/supabase-js'

// Used only for sign-in. Everything else goes through our own API (lib/api.ts).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
