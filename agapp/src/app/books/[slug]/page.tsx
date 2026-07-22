import Image from 'next/image'
import { notFound } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { BookPagesGrid } from '@/components/BookPagesGrid'
import { MyBookToggle } from '@/components/MyBookToggle'
import type { PurchaseLink, Page } from '@/lib/types'

export default async function BookPage({ params }: { params: { slug: string } }) {
  const supabase = createServerSupabase()

  const { data: book } = await supabase
    .from('coloring_books')
    .select('id, slug, title, description, cover_url')
    .eq('slug', params.slug)
    .eq('status', 'published')
    .maybeSingle()

  if (!book) notFound()

  const [{ data: links }, { data: pages }] = await Promise.all([
    supabase
      .from('coloring_book_purchase_links')
      .select('id, book_id, label, url, sort_order')
      .eq('book_id', book.id)
      .order('sort_order'),
    supabase
      .from('pages')
      .select('id, book_id, page_number, title, thumbnail_path, preview_path, full_path, status, sort_order')
      .eq('book_id', book.id)
      .eq('status', 'published')
      .order('page_number'),
  ])

  return (
    <div>
      <div className="mb-8 flex flex-col gap-6 sm:flex-row">
        <div className="relative aspect-[3/4] w-full max-w-[220px] shrink-0 overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900">
          {book.cover_url && <Image src={book.cover_url} alt={book.title} fill className="object-cover" sizes="220px" />}
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <h1 className="text-2xl font-semibold">{book.title}</h1>
          {book.description && <p className="text-neutral-500">{book.description}</p>}
          <div className="flex flex-wrap gap-2">
            {(links as PurchaseLink[] | null)?.map((l) => (
              <a
                key={l.id}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                Купить на {l.label}
              </a>
            ))}
          </div>
          <MyBookToggle bookId={book.id} bookTitle={book.title} />
        </div>
      </div>

      <h2 className="mb-4 text-lg font-semibold">Страницы ({pages?.length ?? 0})</h2>
      <BookPagesGrid slug={book.slug} pages={(pages as Page[]) ?? []} />
    </div>
  )
}
