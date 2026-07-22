import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabase } from '@/lib/supabase/server'

const NAV = [
  { href: '/admin', label: 'Обзор' },
  { href: '/admin/books', label: 'Раскраски' },
  { href: '/admin/news', label: 'Новости' },
  { href: '/admin/markers', label: 'Маркеры' },
  { href: '/admin/moderation', label: 'Модерация' },
  { href: '/admin/achievements', label: 'Достижения' },
  { href: '/admin/settings', label: 'Настройки' },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Защита на уровне UI — вспомогательная (defense in depth). Реальная граница безопасности —
  // RLS-политики в БД (public.is_admin()), которые всё равно проверяются при каждом запросе,
  // даже если кто-то обойдёт этот layout напрямую через API.
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/')

  return (
    <div className="mx-auto flex max-w-6xl gap-8 py-6">
      <aside className="w-48 shrink-0">
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900">
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
