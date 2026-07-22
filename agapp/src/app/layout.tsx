import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Providers } from './providers'
import { Header } from '@/components/Header'
import { BottomNav } from '@/components/BottomNav'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { Analytics } from '@/components/Analytics'
import { createServerSupabase } from '@/lib/supabase/server'

// Метатеги тянутся из app_settings (управляются в /admin/settings), а не захардкожены —
// так админ может поменять SEO title без деплоя нового кода.
export async function generateMetadata(): Promise<Metadata> {
  const supabase = createServerSupabase()
  const { data: settings } = await supabase
    .from('app_settings')
    .select('seo_meta_title, app_name')
    .single()

  const title = settings?.seo_meta_title || 'AMIGEEK.colors — ответы к раскраскам по номерам'
  const appName = settings?.app_name || 'AMIGEEK.colors'

  return {
    title,
    description: 'Цифровые ответы, палитры и подбор маркеров для авторских раскрасок по номерам.',
    manifest: '/manifest.json',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: appName,
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="min-h-screen bg-white text-neutral-900 antialiased dark:bg-neutral-950 dark:text-neutral-100">
        <Providers>
          <Header />
          <main className="mx-auto min-h-screen max-w-6xl px-4 pb-20 pt-4 md:pb-8">
            {children}
          </main>
          <BottomNav />
          <UpdatePrompt />
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
