'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Page, PageProgressStatus } from '@/lib/types'
import clsx from 'clsx'
import { Check, Brush } from 'lucide-react'

const STATUS_STYLES: Record<PageProgressStatus, string> = {
  not_started: 'bg-neutral-100 text-neutral-400 dark:bg-neutral-800',
  in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
}

export function BookPagesGrid({ slug, pages }: { slug: string; pages: Page[] }) {
  const supabase = createClient()
  const [progress, setProgress] = useState<Record<string, PageProgressStatus>>({})
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      setUserId(data.user?.id ?? null)
      if (!data.user) return
      const { data: rows } = await supabase
        .from('user_page_progress')
        .select('page_id, status')
        .eq('user_id', data.user.id)
        .in('page_id', pages.map((p) => p.id))
      const map: Record<string, PageProgressStatus> = {}
      rows?.forEach((r) => { map[r.page_id] = r.status as PageProgressStatus })
      setProgress(map)
    })
  }, [pages, supabase])

  const completedCount = Object.values(progress).filter((s) => s === 'completed').length
  const totalCount = pages.length
  const percent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0

  return (
    <div>
      {userId && totalCount > 0 && (
        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="text-neutral-500">Прогресс по раскраске</span>
            <span className="font-medium">{completedCount} из {totalCount} · {percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {pages.map((page) => {
          const status = progress[page.id] ?? 'not_started'
          return (
            <Link
              key={page.id}
              href={`/books/${slug}/pages/${page.page_number}`}
              className="group relative aspect-square overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
            >
              {page.thumbnail_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/images/${page.id}?variant=thumbnail`}
                  alt={`Страница ${page.page_number}`}
                  className="protected-image h-full w-full object-cover"
                  loading="lazy"
                />
              )}
              <span className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                №{page.page_number}
              </span>
              <span className={clsx('absolute right-1 top-1 rounded-full p-1', STATUS_STYLES[status])}>
                {status === 'completed' ? <Check size={12} /> : <Brush size={12} />}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
