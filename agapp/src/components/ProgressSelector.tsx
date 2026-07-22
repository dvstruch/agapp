'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { PageProgressStatus } from '@/lib/types'
import clsx from 'clsx'

const OPTIONS: { value: PageProgressStatus; label: string }[] = [
  { value: 'not_started', label: 'Не начато' },
  { value: 'in_progress', label: 'В процессе' },
  { value: 'completed', label: 'Завершено' },
]

export function ProgressSelector({ pageId, userId }: { pageId: string; userId: string | null }) {
  const supabase = createClient()
  const [status, setStatus] = useState<PageProgressStatus>('not_started')

  useEffect(() => {
    if (!userId) return
    supabase
      .from('user_page_progress')
      .select('status')
      .eq('user_id', userId)
      .eq('page_id', pageId)
      .maybeSingle()
      .then(({ data }) => { if (data) setStatus(data.status as PageProgressStatus) })
  }, [pageId, userId, supabase])

  if (!userId) return null

  async function update(value: PageProgressStatus) {
    setStatus(value)
    await supabase
      .from('user_page_progress')
      .upsert({ user_id: userId, page_id: pageId, status: value, updated_at: new Date().toISOString() })
    // Проверка достижений — best-effort, не блокирует UI при ошибке
    fetch('/api/achievements/check', { method: 'POST' }).catch(() => {})
  }

  return (
    <div className="flex gap-2">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          onClick={() => update(o.value)}
          className={clsx(
            'rounded-xl border px-3 py-1.5 text-sm font-medium transition',
            status === o.value
              ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30'
              : 'border-neutral-300 text-neutral-500 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-900'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
