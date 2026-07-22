import Link from 'next/link'
import Image from 'next/image'
import { createServerSupabase } from '@/lib/supabase/server'
import { InstallPwaBanner } from '@/components/InstallPwaBanner'
import type { ColoringBook, NewsItem } from '@/lib/types'

export const revalidate = 60

export default async function HomePage() {
  const supabase = createServerSupabase()

  const [{ data: news }, { data: books }] = await Promise.all([
    supabase
      .from('news')
      .select('id, title, cover_url, content_md, published_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(3),
    supabase
      .from('coloring_books')
      .select('id, slug, title, description, cover_url, is_new')
      .eq('status', 'published')
      .order('sort_order', { ascending: true })
      .limit(6),
  ])

  return (
    <div>
      <InstallPwaBanner />

      <section className="mb-10">
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">Добро пожаловать</h1>
        <p className="mb-5 text-neutral-500">Ответы, палитры и подбор маркеров ко всем вашим раскраскам — в одном месте.</p>

        {news && news.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-3">
            {(news as NewsItem[]).map((n) => (
              <article key={n.id} className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
                <h3 className="mb-1 font-medium">{n.title}</h3>
                <p className="line-clamp-3 text-sm text-neutral-500">{n.content_md}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Раскраски</h2>
          <Link href="/catalog" className="text-sm font-medium text-brand-600">Весь каталог →</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {(books as ColoringBook[] | null)?.map((book) => (
            <Link
              key={book.id}
              href={`/books/${book.slug}`}
              className="group overflow-hidden rounded-2xl border border-neutral-200 transition hover:shadow-md dark:border-neutral-800"
            >
              <div className="relative aspect-[3/4] w-full bg-neutral-100 dark:bg-neutral-900">
                {book.cover_url && (
                  <Image src={book.cover_url} alt={book.title} fill className="object-cover" sizes="200px" />
                )}
                {book.is_new && (
                  <span className="absolute left-2 top-2 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-medium text-white">
                    Новинка
                  </span>
                )}
              </div>
              <div className="p-3">
                <h3 className="line-clamp-1 text-sm font-medium">{book.title}</h3>
              </div>
            </Link>
          ))}
          {!books?.length && (
            <p className="col-span-full text-sm text-neutral-500">Раскраски пока не опубликованы.</p>
          )}
        </div>
      </section>
    </div>
  )
}
