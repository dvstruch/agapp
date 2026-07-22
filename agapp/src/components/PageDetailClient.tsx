'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/analytics'
import { PageImageViewer } from './PageImageViewer'
import { ProgressSelector } from './ProgressSelector'
import { PaletteTabs } from './PaletteTabs'
import { NotesBox } from './NotesBox'
import { ChevronLeft, ChevronRight, Heart, ArrowLeft } from 'lucide-react'

export function PageDetailClient({
  bookSlug,
  bookTitle,
  pageId,
  pageNumber,
  totalPages,
  watermarkText,
}: {
  bookSlug: string
  bookTitle: string
  pageId: string
  pageNumber: number
  totalPages: number
  watermarkText: string
}) {
  const supabase = createClient()
  const [userId, setUserId] = useState<string | null>(null)
  const [isFav, setIsFav] = useState(false)

  useEffect(() => {
    trackEvent('page_view', { book_slug: bookSlug, page_number: pageNumber })
  }, [bookSlug, pageNumber])

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)
      if (!uid) return

      const { data: fav } = await supabase
        .from('favorites').select('entity_id').eq('user_id', uid)
        .eq('entity_type', 'page').eq('entity_id', pageId).maybeSingle()
      setIsFav(!!fav)

      // Регистрируем просмотр в "Недавно открытые", ограничиваем 10 последними записями на пользователя
      await supabase.from('recently_viewed').insert({ user_id: uid, page_id: pageId })
      const { data: allViews } = await supabase
        .from('recently_viewed').select('id').eq('user_id', uid).order('viewed_at', { ascending: false })
      if (allViews && allViews.length > 10) {
        const toDelete = allViews.slice(10).map((v) => v.id)
        await supabase.from('recently_viewed').delete().in('id', toDelete)
      }
    })
  }, [pageId, supabase])

  async function toggleFavorite() {
    if (!userId) return
    if (isFav) await supabase.from('favorites').delete().eq('user_id', userId).eq('entity_type', 'page').eq('entity_id', pageId)
    else await supabase.from('favorites').insert({ user_id: userId, entity_type: 'page', entity_id: pageId })
    setIsFav(!isFav)
  }

  const prevHref = pageNumber > 1 ? `/books/${bookSlug}/pages/${pageNumber - 1}` : null
  const nextHref = pageNumber < totalPages ? `/books/${bookSlug}/pages/${pageNumber + 1}` : null

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Link href={`/books/${bookSlug}`} className="flex items-center gap-1 text-sm text-neutral-500 hover:text-brand-600">
          <ArrowLeft size={15} /> {bookTitle}
        </Link>
        <span className="text-sm text-neutral-400">Страница {pageNumber} из {totalPages}</span>
      </div>

      <div className="mb-4 flex items-center gap-2">
        {prevHref ? (
          <Link href={prevHref} className="rounded-full border border-neutral-300 p-2 dark:border-neutral-700"><ChevronLeft size={16} /></Link>
        ) : <span className="w-9" />}
        <div className="flex-1">
          <PageImageViewer pageId={pageId} watermarkText={watermarkText} />
        </div>
        {nextHref ? (
          <Link href={nextHref} className="rounded-full border border-neutral-300 p-2 dark:border-neutral-700"><ChevronRight size={16} /></Link>
        ) : <span className="w-9" />}
      </div>

      <div className="mb-5 flex items-center justify-between gap-2">
        <ProgressSelector pageId={pageId} userId={userId} />
        {userId && (
          <button
            onClick={toggleFavorite}
            aria-label="Избранное"
            className={`rounded-xl border px-3 py-2 ${isFav ? 'border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-900/20' : 'border-neutral-300 text-neutral-500 dark:border-neutral-700'}`}
          >
            <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="mb-6">
        <PaletteTabs pageId={pageId} userId={userId} bookSlug={bookSlug} pageNumber={pageNumber} />
      </div>

      <NotesBox pageId={pageId} userId={userId} />
    </div>
  )
}
