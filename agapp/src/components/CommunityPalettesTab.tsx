'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/analytics'
import type { UserPalette } from '@/lib/types'
import { paletteReportSchema } from '@/lib/zodSchemas'
import { Heart, Flag, Link as LinkIcon } from 'lucide-react'

type Sort = 'top' | 'month' | 'new'

export function CommunityPalettesTab({ pageId, userId }: { pageId: string; userId: string | null }) {
  const supabase = createClient()
  const [sort, setSort] = useState<Sort>('top')
  const [palettes, setPalettes] = useState<UserPalette[]>([])
  const [reportingId, setReportingId] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function load() {
    // Собираем публичные палитры + подсчёт лайков + мой лайк одним проходом (агрегация на клиенте —
    // для MVP-масштаба это приемлемо; при росте — вынести в SQL view/RPC).
    const { data: paletteRows } = await supabase
      .from('user_palettes')
      .select('id, user_id, page_id, name, is_public, created_at, profiles(nickname)')
      .eq('page_id', pageId)
      .eq('is_public', true)

    const ids = (paletteRows ?? []).map((p) => p.id)
    const { data: likes } = ids.length
      ? await supabase.from('palette_likes').select('palette_id, user_id').in('palette_id', ids)
      : { data: [] as { palette_id: string; user_id: string }[] }

    const likeCounts: Record<string, number> = {}
    const likedByMe = new Set<string>()
    likes?.forEach((l) => {
      likeCounts[l.palette_id] = (likeCounts[l.palette_id] ?? 0) + 1
      if (l.user_id === userId) likedByMe.add(l.palette_id)
    })

    let list: UserPalette[] = (paletteRows ?? []).map((p: any) => ({
      id: p.id, user_id: p.user_id, page_id: p.page_id, name: p.name,
      is_public: p.is_public, created_at: p.created_at,
      author_nickname: p.profiles?.nickname ?? 'Пользователь',
      likes_count: likeCounts[p.id] ?? 0,
      liked_by_me: likedByMe.has(p.id),
    }))

    const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000
    if (sort === 'new') list = list.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    else if (sort === 'month')
      list = list
        .filter((p) => +new Date(p.created_at) >= monthAgo)
        .sort((a, b) => (b.likes_count ?? 0) - (a.likes_count ?? 0))
    else list = list.sort((a, b) => (b.likes_count ?? 0) - (a.likes_count ?? 0))

    setPalettes(list)
  }

  useEffect(() => { load() }, [pageId, sort, userId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!palettes.length || !window.location.hash.startsWith('#palette-')) return
    const id = window.location.hash.replace('#palette-', '')
    const el = document.getElementById(`palette-${id}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [palettes])

  async function copyLink(paletteId: string) {
    const url = `${window.location.origin}${window.location.pathname}#palette-${paletteId}`
    await navigator.clipboard.writeText(url)
    setCopiedId(paletteId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  async function toggleLike(p: UserPalette) {
    if (!userId) return
    if (p.liked_by_me) {
      await supabase.from('palette_likes').delete().eq('user_id', userId).eq('palette_id', p.id)
    } else {
      await supabase.from('palette_likes').insert({ user_id: userId, palette_id: p.id })
      trackEvent('palette_liked', { palette_id: p.id, palette_name: p.name })
    }
    load()
  }

  async function submitReport(paletteId: string) {
    const parsed = paletteReportSchema.safeParse({ reason: reportReason })
    if (!parsed.success || !userId) return
    await supabase.from('palette_reports').insert({ palette_id: paletteId, reporter_id: userId, reason: reportReason })
    setReportingId(null)
    setReportReason('')
  }

  return (
    <div>
      <div className="mb-3 flex gap-2">
        {([
          { value: 'top', label: 'По лайкам' },
          { value: 'month', label: 'За месяц' },
          { value: 'new', label: 'Новые' },
        ] as { value: Sort; label: string }[]).map((o) => (
          <button
            key={o.value}
            onClick={() => setSort(o.value)}
            className={`rounded-lg px-2.5 py-1 text-xs ${sort === o.value ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'bg-neutral-100 dark:bg-neutral-800'}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-2">
        {palettes.map((p) => (
          <li
            key={p.id}
            id={`palette-${p.id}`}
            className="scroll-mt-24 rounded-xl border border-neutral-200 p-3 transition dark:border-neutral-800"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{p.name}</p>
                <p className="text-xs text-neutral-400">
                  {p.author_nickname} · {new Date(p.created_at).toLocaleDateString('ru-RU')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => toggleLike(p)} disabled={!userId} className="flex items-center gap-1 text-sm">
                  <Heart size={15} fill={p.liked_by_me ? 'currentColor' : 'none'} className={p.liked_by_me ? 'text-rose-600' : 'text-neutral-400'} />
                  {p.likes_count}
                </button>
                <button onClick={() => copyLink(p.id)} aria-label="Скопировать ссылку" className="text-neutral-300 hover:text-neutral-500">
                  {copiedId === p.id ? <span className="text-xs text-emerald-600">Скопировано!</span> : <LinkIcon size={14} />}
                </button>
                <button onClick={() => setReportingId(p.id)} aria-label="Пожаловаться" className="text-neutral-300 hover:text-neutral-500">
                  <Flag size={14} />
                </button>
              </div>
            </div>

            {reportingId === p.id && (
              <div className="mt-2 flex flex-col gap-2 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                <input
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Причина жалобы"
                  className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
                <div className="flex gap-2">
                  <button onClick={() => submitReport(p.id)} className="rounded-lg bg-red-600 px-2.5 py-1 text-xs text-white">Отправить</button>
                  <button onClick={() => setReportingId(null)} className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs dark:border-neutral-700">Отмена</button>
                </div>
              </div>
            )}
          </li>
        ))}
        {!palettes.length && <p className="text-sm text-neutral-400">Пока никто не поделился палитрой для этой страницы.</p>}
      </ul>
    </div>
  )
}
