import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/types'

// Клиент для Server Components / Route Handlers — читает сессию из cookies.
export function createServerSupabase() {
  const cookieStore = cookies()
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name) => cookieStore.get(name)?.value,
        set: (name, value, options) => {
          try { cookieStore.set({ name, value, ...options }) } catch { /* no-op в RSC без write-доступа */ }
        },
        remove: (name, options) => {
          try { cookieStore.set({ name, value: '', ...options }) } catch { /* no-op */ }
        },
      },
    }
  )
}
