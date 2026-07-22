'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AchievementDefinition, UserAchievement } from '@/lib/types'
import { Trophy, Lock } from 'lucide-react'
import clsx from 'clsx'

export default function AchievementsPage() {
  const supabase = createClient()
  const [defs, setDefs] = useState<AchievementDefinition[]>([])
  const [progress, setProgress] = useState<Record<string, UserAchievement>>({})
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)

      const { data: definitions } = await supabase
        .from('achievements_definitions')
        .select('id, code, title, description, icon, condition_type, threshold, is_hidden, sort_order')
        .order('sort_order')
      setDefs(definitions ?? [])

      if (uid) {
        await fetch('/api/achievements/check', { method: 'POST' })
        const { data: rows } = await supabase.from('user_achievements').select('*').eq('user_id', uid)
        const map: Record<string, UserAchievement> = {}
        rows?.forEach((r) => { map[r.achievement_id] = r as UserAchievement })
        setProgress(map)
      }
    })
  }, [supabase])

  const unlocked = defs.filter((d) => progress[d.id]?.unlocked_at)
  const inProgress = defs.filter((d) => !progress[d.id]?.unlocked_at && !d.is_hidden)
  const hidden = defs.filter((d) => !progress[d.id]?.unlocked_at && d.is_hidden)

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Достижения</h1>
      {!userId && <p className="mb-6 text-sm text-neutral-500">Войдите, чтобы отслеживать свои достижения.</p>}

      <Section title="Получено" items={unlocked} progress={progress} />
      <Section title="В процессе" items={inProgress} progress={progress} />
      <Section title="Скрытые" items={hidden} progress={progress} hideDetails />
    </div>
  )
}

function Section({
  title, items, progress, hideDetails,
}: { title: string; items: AchievementDefinition[]; progress: Record<string, UserAchievement>; hideDetails?: boolean }) {
  if (!items.length) return null
  return (
    <div className="mb-8">
      <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-400">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((a) => {
          const p = progress[a.id]
          const unlocked = !!p?.unlocked_at
          return (
            <div key={a.id} className={clsx('flex items-start gap-3 rounded-2xl border p-4', unlocked ? 'border-brand-300 bg-brand-50 dark:bg-brand-900/20' : 'border-neutral-200 dark:border-neutral-800')}>
              <div className={clsx('flex h-9 w-9 items-center justify-center rounded-full text-base', unlocked ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-neutral-400 dark:bg-neutral-800')}>
                {hideDetails && !unlocked ? <Lock size={16} /> : a.icon ? <span>{a.icon}</span> : <Trophy size={16} />}
              </div>
              <div>
                <p className="text-sm font-medium">{hideDetails && !unlocked ? '???' : a.title}</p>
                {!(hideDetails && !unlocked) && a.description && <p className="text-xs text-neutral-500">{a.description}</p>}
                {!unlocked && !hideDetails && (
                  <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div className="h-full bg-brand-500" style={{ width: `${Math.min(100, ((p?.progress ?? 0) / a.threshold) * 100)}%` }} />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
