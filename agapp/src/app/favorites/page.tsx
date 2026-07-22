'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import clsx from 'clsx'

type Tab = 'books' | 'pages'

export default function FavoritesPage() {
  const supabase = createClient()
  const [tab, setTab] = useState<Tab>('books')
  const [books, setBooks] = useState<any[]>([])
  const [pages, setPages] = useState<any[]>([])
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)
      if (!uid) return

      const { data: favBooks } = await supabase
        .from('favorites').select('entity_id').eq('user_id', uid).eq('entity_type', 'book')
      const bookIds = (favBooks ?? []).map((f) => f.entity_id)
      if (bookIds.length) {
        const { data } = await supabase.from('coloring_books').select('id, slug, title, cover_url').in('id', bookIds)
        setBooks(data ?? [])
      }

      const { data: favPages } = await supabase
        .from('favorites').select('entity_id').eq('user_id', uid).eq('entity_type', 'page')
      const pageIds = (favPages ?? []).map((f) => f.entity_id)
      if (pageIds.length) {
        const { data } = await supabase
          .from('pages')
          .select('id, page_number, coloring_books(slug, title)')
          .in('id', pageIds)
        setPages(data ?? [])
      }
    })
  }, [supabase])

  if (!userId) {
    return (
      <div className="py-16 text-center">
        <p className="mb-3 text-neutral-500">Войдите, чтобы видеть избранное.</p>
        <Link href="/auth/login" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white">Войти</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Избранное</h1>
      <div className="mb-4 flex gap-2">
        {(['books', 'pages'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx('rounded-xl px-3 py-1.5 text-sm', tab === t ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'bg-neutral-100 dark:bg-neutral-800')}
          >
            {t === 'books' ? 'Раскраски' : 'Страницы'}
          </button>
        ))}
      </div>

      {tab === 'books' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {books.map((b) => (
            <Link key={b.id} href={`/books/${b.slug}`} className="rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800">
              {b.title}
            </Link>
          ))}
          {!books.length && <p className="text-sm text-neutral-400">Нет избранных раскрасок.</p>}
        </div>
      )}

      {tab === 'pages' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {pages.map((p: any) => (
            <Link key={p.id} href={`/books/${p.coloring_books.slug}/pages/${p.page_number}`} className="rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800">
              {p.coloring_books.title} · стр. {p.page_number}
            </Link>
          ))}
          {!pages.length && <p className="text-sm text-neutral-400">Нет избранных страниц.</p>}
        </div>
      )}
    </div>
  )
}
