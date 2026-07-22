'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function RecentPage() {
  const supabase = createClient()
  const [items, setItems] = useState<any[]>([])

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: rows } = await supabase
        .from('recently_viewed')
        .select('id, viewed_at, pages(id, page_number, thumbnail_path, coloring_books(slug, title))')
        .eq('user_id', data.user.id)
        .order('viewed_at', { ascending: false })
        .limit(10)
      setItems(rows ?? [])
    })
  }, [supabase])

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Недавно открытые</h1>
      <ul className="flex flex-col gap-2">
        {items.map((row: any) => {
          const page = row.pages
          if (!page) return null
          return (
            <li key={row.id}>
              <Link
                href={`/books/${page.coloring_books.slug}/pages/${page.page_number}`}
                className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900">
                  {page.thumbnail_path && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/images/${page.id}?variant=thumbnail`} alt="" className="protected-image h-full w-full object-cover" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">{page.coloring_books.title}</p>
                  <p className="text-xs text-neutral-400">Страница {page.page_number} · {new Date(row.viewed_at).toLocaleString('ru-RU')}</p>
                </div>
              </Link>
            </li>
          )
        })}
        {!items.length && <p className="text-sm text-neutral-400">Вы ещё не открывали ни одной страницы.</p>}
      </ul>
    </div>
  )
}
