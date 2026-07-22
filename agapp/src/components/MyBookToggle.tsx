'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/analytics'
import { Heart, Library, Check } from 'lucide-react'

export function MyBookToggle({ bookId, bookTitle }: { bookId: string; bookTitle: string }) {
  const supabase = createClient()
  const [userId, setUserId] = useState<string | null>(null)
  const [inMy, setInMy] = useState(false)
  const [isFav, setIsFav] = useState(false)

  useEffect(() => {
    trackEvent('book_view', { book_id: bookId, book_title: bookTitle })
  }, [bookId, bookTitle])

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)
      if (!uid) return
      const [{ data: my }, { data: fav }] = await Promise.all([
        supabase.from('user_coloring_books').select('book_id').eq('user_id', uid).eq('book_id', bookId).maybeSingle(),
        supabase.from('favorites').select('entity_id').eq('user_id', uid).eq('entity_type', 'book').eq('entity_id', bookId).maybeSingle(),
      ])
      setInMy(!!my)
      setIsFav(!!fav)
    })
  }, [bookId, supabase])

  if (!userId) return null

  return (
    <div className="flex gap-2">
      <button
        onClick={async () => {
          if (inMy) await supabase.from('user_coloring_books').delete().eq('user_id', userId).eq('book_id', bookId)
          else await supabase.from('user_coloring_books').insert({ user_id: userId, book_id: bookId })
          setInMy(!inMy)
        }}
        className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        {inMy ? <Check size={16} /> : <Library size={16} />}
        {inMy ? 'В моих раскрасках' : 'Добавить в мои'}
      </button>
      <button
        onClick={async () => {
          if (isFav) await supabase.from('favorites').delete().eq('user_id', userId).eq('entity_type', 'book').eq('entity_id', bookId)
          else await supabase.from('favorites').insert({ user_id: userId, entity_type: 'book', entity_id: bookId })
          setIsFav(!isFav)
        }}
        aria-label="Избранное"
        className={`rounded-xl border px-3 py-2 ${isFav ? 'border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-900/20' : 'border-neutral-300 text-neutral-500 dark:border-neutral-700'}`}
      >
        <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}
