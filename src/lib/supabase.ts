import { createClient } from '@supabase/supabase-js'

const stagingRef = 'fnoiajqlydqqdxjesnzq'
const stagingUrl = `https://${stagingRef}.supabase.co`

function isBrowserKey(key: string) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false
  try {
    const payload = JSON.parse(atob(key.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')))
    return payload.role === 'anon' && payload.ref === stagingRef
  } catch {
    return false
  }
}

const url = import.meta.env.VITE_STAGING_URL?.trim().replace(/\/$/, '')
const key = import.meta.env.VITE_STAGING_PUBLISHABLE_KEY?.trim()

export const supabase = import.meta.env.VITE_STAGING_READY === 'true' && url === stagingUrl && key && isBrowserKey(key)
  ? createClient(stagingUrl, key, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } })
  : null
