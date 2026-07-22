'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Library } from 'lucide-react'

interface MyBookRow {
  book: { id: string; slug: string; title: string; cover_url: string | null }
  total: number
  completed: number
}

export default function MyBooksPage() {
  const supabase = createClient()
  const [rows, setRows] = useState<MyBookRow[] | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)
      if (!uid) { setRows([]); return }

      const { data: my } = await supabase
        .from('user_coloring_books')
        .select('coloring_books(id, slug, title, cover_url)')
        .eq('user_id', uid)

      const result: MyBookRow[] = []
      for (const row of my ?? []) {
        const book = (row as any).coloring_books
        if (!book) continue
        const { data: pages } = await supabase.from('pages').select('id').eq('book_id', book.id).eq('status', 'published')
        const pageIds = (pages ?? []).map((p) => p.id)
        const { count: completed } = pageIds.length
          ? await supabase.from('user_page_progress').select('*', { count: 'exact', head: true })
              .eq('user_id', uid).eq('status', 'completed').in('page_id', pageIds)
          : { count: 0 }
        result.push({ book, total: pageIds.length, completed: completed ?? 0 })
      }
      setRows(result)
    })
  }, [supabase])

  if (!userId && rows) {
    return (
      <div className="py-16 text-center">
        <p className="mb-3 text-neutral-500">Войдите, чтобы видеть свои раскраски.</p>
        <Link href="/auth/login" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white">Войти</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Мои раскраски</h1>
      {rows?.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-neutral-500">
          <Library size={32} />
          <p>Пока нет добавленных раскрасок.</p>
          <Link href="/catalog" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white">Перейти в каталог</Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {rows?.map(({ book, total, completed }) => (
          <Link key={book.id} href={`/books/${book.slug}`} className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
            <div className="relative aspect-[3/4] w-full bg-neutral-100 dark:bg-neutral-900">
              {book.cover_url && <Image src={book.cover_url} alt={book.title} fill className="object-cover" sizes="200px" />}
            </div>
            <div className="p-3">
              <h3 className="mb-1.5 line-clamp-1 text-sm font-medium">{book.title}</h3>
              <div className="mb-1 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div className="h-full bg-brand-500" style={{ width: `${total ? (completed / total) * 100 : 0}%` }} />
              </div>
              <p className="text-xs text-neutral-400">{completed} из {total} завершено</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
