import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anahtar = import.meta.env.VITE_SUPABASE_ANAHTAR as string | undefined
/** Ayar yoksa null: site girişsiz çalışır. */
export const supabase = url && anahtar ? createClient(url, anahtar, { auth: { flowType: 'pkce' } }) : null
