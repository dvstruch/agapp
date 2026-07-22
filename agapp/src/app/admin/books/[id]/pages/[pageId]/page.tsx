'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Page, OfficialColor, HueGroup } from '@/lib/types'
import { HUE_GROUP_LABELS } from '@/lib/colorUtils'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'

const HUE_OPTIONS = Object.keys(HUE_GROUP_LABELS) as HueGroup[]

export default function AdminPageEditor() {
  const { id: bookId, pageId } = useParams<{ id: string; pageId: string }>()
  const supabase = createClient()

  const [page, setPage] = useState<Page | null>(null)
  const [colors, setColors] = useState<OfficialColor[]>([])
  const [uploading, setUploading] = useState(false)
  const [newColor, setNewColor] = useState({ code: '', hex: '#000000', hue_group: 'other' as HueGroup })

  async function load() {
    const { data: p } = await supabase.from('pages').select('*').eq('id', pageId).single()
    setPage(p)
    const { data: c } = await supabase.from('official_palette_colors').select('*').eq('page_id', pageId).order('sort_order')
    setColors(c ?? [])
  }
  useEffect(() => { load() }, [pageId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function saveField(field: keyof Page, value: any) {
    setPage((p) => (p ? { ...p, [field]: value } : p))
    await supabase.from('pages').update({ [field]: value }).eq('id', pageId)
  }

  async function uploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('page_id', pageId)
    try {
      const res = await fetch('/api/admin/pages/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        alert(`Не удалось загрузить изображение (${res.status}): ${body?.error ?? 'неизвестная ошибка'}`)
        return
      }
      load()
    } catch (err) {
      alert('Не удалось загрузить изображение: проблема сети или сервера. Проверьте консоль/логи контейнера.')
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  async function addColor() {
    const nextNumber = (colors[colors.length - 1]?.color_number ?? 0) + 1
    await supabase.from('official_palette_colors').insert({
      page_id: pageId, color_number: nextNumber, code: newColor.code || `C${nextNumber}`,
      hex: newColor.hex, hue_group: newColor.hue_group, sort_order: nextNumber,
    })
    setNewColor({ code: '', hex: '#000000', hue_group: 'other' })
    load()
  }
  async function removeColor(colorId: string) {
    await supabase.from('official_palette_colors').delete().eq('id', colorId)
    load()
  }

  async function updateColor(colorId: string, patch: Partial<Pick<OfficialColor, 'hex' | 'code' | 'hue_group'>>) {
    // Оптимистичное обновление локального состояния — не ждём ответа сервера, чтобы пикер не дёргался
    setColors((prev) => prev.map((c) => (c.id === colorId ? { ...c, ...patch } : c)))
    await supabase.from('official_palette_colors').update(patch).eq('id', colorId)
  }

  if (!page) return <p className="text-sm text-neutral-500">Загрузка…</p>

  return (
    <div>
      <Link href={`/admin/books/${bookId}`} className="mb-4 flex items-center gap-1.5 text-sm text-neutral-500"><ArrowLeft size={15} /> К раскраске</Link>
      <h1 className="mb-6 text-xl font-semibold">Страница №{page.page_number}</h1>

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <input
          type="number" value={page.page_number} onChange={(e) => saveField('page_number', Number(e.target.value))}
          className="w-24 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
        <select value={page.status} onChange={(e) => saveField('status', e.target.value)} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
          <option value="draft">Черновик</option>
          <option value="published">Опубликовано</option>
          <option value="hidden">Скрыто</option>
        </select>
        <label className="cursor-pointer rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700">
          {uploading ? 'Обрабатываем (thumb/preview/full)…' : 'Загрузить изображение примера'}
          <input type="file" accept="image/*" onChange={uploadImage} className="hidden" />
        </label>
      </div>

      {page.preview_path && (
        <div className="mb-8 max-w-xs overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
          {/* Админ уже авторизован — переиспользуем тот же защищённый роут отдачи */}
          <img src={`/api/images/${page.id}?variant=preview`} alt="" className="w-full" />
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-400">Официальная палитра ({colors.length}/35)</h2>
        <ul className="mb-4 flex flex-col gap-2">
          {colors.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
              <span className="w-6 text-sm text-neutral-400">{c.color_number}</span>
              <input
                type="color"
                value={c.hex}
                onChange={(e) => updateColor(c.id, { hex: e.target.value })}
                className="h-7 w-9 rounded border border-neutral-200 dark:border-neutral-700"
                aria-label="Изменить цвет"
              />
              <input
                value={c.code}
                onChange={(e) => updateColor(c.id, { code: e.target.value })}
                className="w-24 flex-1 rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-sm dark:border-neutral-700"
              />
              <select
                value={c.hue_group}
                onChange={(e) => updateColor(c.id, { hue_group: e.target.value as HueGroup })}
                className="rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-xs dark:border-neutral-700"
              >
                {HUE_OPTIONS.map((h) => <option key={h} value={h}>{HUE_GROUP_LABELS[h]}</option>)}
              </select>
              <button onClick={() => removeColor(c.id)}><Trash2 size={14} className="text-neutral-400 hover:text-red-600" /></button>
            </li>
          ))}
        </ul>
        {colors.length < 35 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-neutral-300 p-3 dark:border-neutral-700">
            <input placeholder="Код (напр. C7)" value={newColor.code} onChange={(e) => setNewColor({ ...newColor, code: e.target.value })} className="w-28 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
            <input type="color" value={newColor.hex} onChange={(e) => setNewColor({ ...newColor, hex: e.target.value })} className="h-8 w-10 rounded" />
            <select value={newColor.hue_group} onChange={(e) => setNewColor({ ...newColor, hue_group: e.target.value as HueGroup })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
              {HUE_OPTIONS.map((h) => <option key={h} value={h}>{HUE_GROUP_LABELS[h]}</option>)}
            </select>
            <button onClick={addColor} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white"><Plus size={14} /> Добавить цвет</button>
          </div>
        )}
      </section>
    </div>
  )
}
