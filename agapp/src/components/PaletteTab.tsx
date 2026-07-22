'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Marker, OfficialColor } from '@/lib/types'
import { MarkerPickerModal } from './MarkerPickerModal'
import { trackEvent } from '@/lib/analytics'
import { Share2, Check, Link as LinkIcon, EyeOff } from 'lucide-react'

/**
 * Объединённая вкладка "Палитра" (см. правку от пользователя, п.3-4):
 * вместо трёх сущностей (официальная палитра / именные "мои палитры" / сообщество)
 * теперь одна рабочая палитра на пользователя+страницу: цветовой код от автора + место
 * для подбора своего маркера на каждый цвет (автосохранение в user_marker_selections,
 * как и раньше). Кнопка "Поделиться" внизу публикует текущий набор выборов в
 * user_palettes (is_public=true) — она и появляется во вкладке "Палитры сообщества".
 * Если у пользователя уже есть опубликованная палитра для этой страницы — повторное
 * нажатие "Поделиться" просто обновляет её текущими выборами, а не плодит дубликаты.
 */
export function PaletteTab({
  pageId, userId, bookSlug, pageNumber,
}: { pageId: string; userId: string | null; bookSlug: string; pageNumber: number }) {
  const supabase = createClient()
  const [colors, setColors] = useState<OfficialColor[]>([])
  const [selections, setSelections] = useState<Record<string, Marker>>({})
  const [activeColor, setActiveColor] = useState<OfficialColor | null>(null)

  const [myPaletteId, setMyPaletteId] = useState<string | null>(null)
  const [isPublic, setIsPublic] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    supabase
      .from('official_palette_colors')
      .select('id, page_id, color_number, code, hex, hue_group, sort_order')
      .eq('page_id', pageId)
      .order('sort_order')
      .then(({ data }) => setColors(data ?? []))
  }, [pageId, supabase])

  useEffect(() => {
    if (!userId || !colors.length) return
    supabase
      .from('user_marker_selections')
      .select('official_color_id, markers(id, brand_id, code, name, hex, hue_group, sort_order)')
      .eq('user_id', userId)
      .in('official_color_id', colors.map((c) => c.id))
      .then(({ data }) => {
        const map: Record<string, Marker> = {}
        data?.forEach((row: any) => { if (row.markers) map[row.official_color_id] = row.markers })
        setSelections(map)
      })
  }, [colors, userId, supabase])

  useEffect(() => {
    if (!userId) return
    supabase
      .from('user_palettes')
      .select('id, is_public')
      .eq('user_id', userId)
      .eq('page_id', pageId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) { setMyPaletteId(data.id); setIsPublic(data.is_public) }
      })
  }, [pageId, userId, supabase])

  async function share() {
    if (!userId) return
    const chosenCount = Object.keys(selections).length
    if (!chosenCount) {
      alert('Сначала подберите хотя бы один маркер, чтобы поделиться палитрой.')
      return
    }
    setSharing(true)
    try {
      let paletteId = myPaletteId
      if (!paletteId) {
        const { data: created, error } = await supabase
          .from('user_palettes')
          .insert({ user_id: userId, page_id: pageId, name: `Палитра к странице ${pageNumber}`, is_public: true })
          .select('id')
          .single()
        if (error || !created) throw error
        paletteId = created.id
        setMyPaletteId(created.id)
      } else {
        await supabase.from('user_palettes').update({ is_public: true }).eq('id', paletteId)
      }

      // Полностью пересобираем состав цветов палитры из текущих выборов пользователя
      await supabase.from('user_palette_colors').delete().eq('palette_id', paletteId)
      const rows = Object.entries(selections).map(([official_color_id, marker]) => ({
        palette_id: paletteId, official_color_id, marker_id: marker.id,
      }))
      if (rows.length) await supabase.from('user_palette_colors').insert(rows)

      setIsPublic(true)
      trackEvent('palette_shared', { page_id: pageId, colors_count: rows.length })
      fetch('/api/achievements/check', { method: 'POST' }).catch(() => {})
    } catch (err) {
      alert('Не удалось опубликовать палитру. Попробуйте ещё раз.')
      console.error(err)
    } finally {
      setSharing(false)
    }
  }

  async function unshare() {
    if (!myPaletteId) return
    await supabase.from('user_palettes').update({ is_public: false }).eq('id', myPaletteId)
    setIsPublic(false)
  }

  async function copyLink() {
    if (!myPaletteId) return
    const url = `${window.location.origin}/books/${bookSlug}/pages/${pageNumber}#palette-${myPaletteId}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div>
      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {colors.map((c) => {
          const chosen = selections[c.id]
          return (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <span className="w-6 text-sm text-neutral-400">{c.color_number}</span>
              <span className="h-8 w-8 shrink-0 rounded-lg border border-neutral-200 dark:border-neutral-700" style={{ backgroundColor: c.hex }} />
              <span className="flex-1 text-sm font-medium">{c.code}</span>
              {chosen && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-500">
                  <span className="h-4 w-4 rounded border" style={{ backgroundColor: chosen.hex }} />
                  {chosen.code}
                </span>
              )}
              <button
                onClick={() => setActiveColor(c)}
                className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                {chosen ? 'Изменить' : 'Подобрать маркер'}
              </button>
            </li>
          )
        })}
        {!colors.length && <p className="py-4 text-sm text-neutral-400">Автор пока не добавил цветовой код для этой страницы.</p>}
      </ul>

      {userId && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          {!isPublic ? (
            <button
              onClick={share}
              disabled={sharing}
              className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              <Share2 size={15} /> {sharing ? 'Публикуем…' : 'Поделиться с сообществом'}
            </button>
          ) : (
            <>
              <span className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                <Check size={15} /> Опубликовано в сообществе
              </span>
              <button onClick={share} disabled={sharing} className="rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700">
                Обновить публикацию
              </button>
              <button onClick={copyLink} className="flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700">
                <LinkIcon size={14} /> {copied ? 'Ссылка скопирована!' : 'Скопировать ссылку'}
              </button>
              <button onClick={unshare} className="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-600">
                <EyeOff size={12} /> Скрыть из сообщества
              </button>
            </>
          )}
        </div>
      )}

      {activeColor && (
        <MarkerPickerModal
          officialColor={activeColor}
          userId={userId}
          onClose={() => setActiveColor(null)}
          onSelected={(marker) => setSelections((s) => ({ ...s, [activeColor.id]: marker }))}
        />
      )}
    </div>
  )
}
