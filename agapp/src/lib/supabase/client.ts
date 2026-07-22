'use client'
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/types'

// Клиент для использования в клиентских компонентах ('use client').
// Работает с anon key + текущей сессией пользователя, все запросы проходят через RLS.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
