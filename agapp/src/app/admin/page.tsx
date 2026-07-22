import { createServerSupabase } from '@/lib/supabase/server'

export default async function AdminHome() {
  const supabase = createServerSupabase()
  const [{ count: books }, { count: pages }, { count: users }, { count: palettes }, { count: reports }] = await Promise.all([
    supabase.from('coloring_books').select('*', { count: 'exact', head: true }),
    supabase.from('pages').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('user_palettes').select('*', { count: 'exact', head: true }).eq('is_public', true),
    supabase.from('palette_reports').select('*', { count: 'exact', head: true }).eq('resolved', false),
  ])

  const stats = [
    { label: 'Раскрасок', value: books },
    { label: 'Страниц', value: pages },
    { label: 'Пользователей', value: users },
    { label: 'Публичных палитр', value: palettes },
    { label: 'Открытых жалоб', value: reports },
  ]

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Обзор</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <p className="text-2xl font-semibold">{s.value ?? 0}</p>
            <p className="text-sm text-neutral-500">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
