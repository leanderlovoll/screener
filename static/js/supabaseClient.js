import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Bytt ut disse med dine egne verdier fra Supabase-dashbordet:
// https://app.supabase.com -> Settings -> API
const SUPABASE_URL = 'https://iybjagebfehfeugbjsru.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_XtJlxxUjNYSNiOi7EacoVw_LmhQC9oP'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
