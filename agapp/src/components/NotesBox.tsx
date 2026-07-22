'use client'
import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { noteSchema } from '@/lib/zodSchemas'

export function NotesBox({ pageId, userId }: { pageId: string; userId: string | null }) {
  const supabase = createClient()
  const [content, setContent] = useState('')
  const [saved, setSaved] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!userId) return
    supabase
      .from('user_page_notes')
      .select('content')
      .eq('user_id', userId)
      .eq('page_id', pageId)
      .maybeSingle()
      .then(({ data }) => { if (data) setContent(data.content) })
  }, [pageId, userId, supabase])

  function handleChange(value: string) {
    setContent(value)
    setSaved(false)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const parsed = noteSchema.safeParse({ content: value })
      if (!parsed.success || !userId) return
      await supabase
        .from('user_page_notes')
        .upsert({ user_id: userId, page_id: pageId, content: value, updated_at: new Date().toISOString() })
      setSaved(true)
    }, 800)
  }

  if (!userId) return null

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Заметки</h3>
        <span className="text-xs text-neutral-400">{saved ? 'Сохранено' : 'Сохраняем…'}</span>
      </div>
      <textarea
        value={content}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Например: смешивала R21 с R29 для теней…"
        rows={3}
        className="w-full rounded-xl border border-neutral-300 bg-white p-3 text-sm outline-none focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900"
      />
    </div>
  )
}
