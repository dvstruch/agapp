'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import type { ColoringBook } from '@/lib/types'
import { Plus, Check } from 'lucide-react'

export default function CatalogPage() {
  const supabase = createClient()
  const queryClient = useQueryClient()
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [supabase])

  const { data: books } = useQuery({
    queryKey: ['catalog-books'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coloring_books')
        .select('id, slug, title, description, cover_url, is_new')
        .eq('status', 'published')
        .order('sort_order', { ascending: true })
      if (error) throw error
      return data as ColoringBook[]
    },
  })

  const { data: myBookIds } = useQuery({
    queryKey: ['my-book-ids', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase.from('user_coloring_books').select('book_id').eq('user_id', userId!)
      return new Set((data ?? []).map((r) => r.book_id))
    },
  })

  async function toggleMy(bookId: string, inMy: boolean) {
    if (!userId) return
    if (inMy) {
      await supabase.from('user_coloring_books').delete().eq('user_id', userId).eq('book_id', bookId)
    } else {
      await supabase.from('user_coloring_books').insert({ user_id: userId, book_id: bookId })
    }
    queryClient.invalidateQueries({ queryKey: ['my-book-ids', userId] })
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Каталог раскрасок</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {books?.map((book) => {
          const inMy = myBookIds?.has(book.id) ?? false
          return (
            <div key={book.id} className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
              <Link href={`/books/${book.slug}`} className="relative block aspect-[3/4] w-full bg-neutral-100 dark:bg-neutral-900">
                {book.cover_url && <Image src={book.cover_url} alt={book.title} fill className="object-cover" sizes="200px" />}
                {book.is_new && (
                  <span className="absolute left-2 top-2 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-medium text-white">Новинка</span>
                )}
              </Link>
              <div className="flex items-center justify-between gap-2 p-3">
                <Link href={`/books/${book.slug}`} className="line-clamp-1 text-sm font-medium">{book.title}</Link>
                {userId && (
                  <button
                    onClick={() => toggleMy(book.id, inMy)}
                    aria-label={inMy ? 'Убрать из моих' : 'Добавить в мои'}
                    className={`shrink-0 rounded-full p-1.5 ${inMy ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40' : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'}`}
                  >
                    {inMy ? <Check size={14} /> : <Plus size={14} />}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
