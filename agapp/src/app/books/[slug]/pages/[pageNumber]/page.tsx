import { notFound } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { PageDetailClient } from '@/components/PageDetailClient'

export default async function PageDetail({
  params,
}: {
  params: { slug: string; pageNumber: string }
}) {
  const supabase = createServerSupabase()

  const { data: book } = await supabase
    .from('coloring_books')
    .select('id, slug, title')
    .eq('slug', params.slug)
    .eq('status', 'published')
    .maybeSingle()
  if (!book) notFound()

  const { data: page } = await supabase
    .from('pages')
    .select('id, page_number')
    .eq('book_id', book.id)
    .eq('page_number', Number(params.pageNumber))
    .eq('status', 'published')
    .maybeSingle()
  if (!page) notFound()

  const { count: totalPages } = await supabase
    .from('pages')
    .select('*', { count: 'exact', head: true })
    .eq('book_id', book.id)
    .eq('status', 'published')

  const { data: settings } = await supabase.from('app_settings').select('watermark_text').single()

  return (
    <PageDetailClient
      bookSlug={book.slug}
      bookTitle={book.title}
      pageId={page.id}
      pageNumber={page.page_number}
      totalPages={totalPages ?? 1}
      watermarkText={settings?.watermark_text ?? 'AMIGEEK.colors'}
    />
  )
}
