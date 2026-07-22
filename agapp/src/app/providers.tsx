'use client'
import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { useThemeStore } from '@/store/themeStore'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  }))
  const hydrate = useThemeStore((s) => s.hydrate)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => hydrate(data.user?.id ?? null))

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrate(session?.user?.id ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [hydrate])

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
