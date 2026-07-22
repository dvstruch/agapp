'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AchievementDefinition } from '@/lib/types'
import { Plus, Trash2 } from 'lucide-react'

const CONDITION_TYPES = [
  'books_added', 'pages_in_progress', 'pages_completed', 'palettes_created',
  'palettes_published', 'palette_likes', 'books_completed', 'favorites_count',
]

export default function AdminAchievementsPage() {
  const supabase = createClient()
  const [items, setItems] = useState<AchievementDefinition[]>([])
  const [form, setForm] = useState({
    code: '', title: '', description: '', icon: '', condition_type: CONDITION_TYPES[0], threshold: 1, is_hidden: false,
  })

  async function load() {
    const { data } = await supabase.from('achievements_definitions').select('*').order('sort_order')
    setItems((data as AchievementDefinition[]) ?? [])
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    if (!form.code || !form.title) return
    await supabase.from('achievements_definitions').insert({ ...form, sort_order: items.length })
    setForm({ code: '', title: '', description: '', icon: '', condition_type: CONDITION_TYPES[0], threshold: 1, is_hidden: false })
    load()
  }
  async function remove(id: string) {
    if (!confirm('Удалить достижение? Прогресс пользователей по нему будет потерян.')) return
    await supabase.from('achievements_definitions').delete().eq('id', id)
    load()
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Достижения</h1>

      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
        <input placeholder="Код (уникальный, латиницей)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
        <input placeholder="Название" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
        <input placeholder="Описание" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="col-span-2 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
        <input placeholder="Иконка (эмодзи, напр. 🏆) — необязательно" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="col-span-2 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
        <select value={form.condition_type} onChange={(e) => setForm({ ...form, condition_type: e.target.value })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
          {CONDITION_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="number" min={1} value={form.threshold} onChange={(e) => setForm({ ...form, threshold: Number(e.target.value) })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
        <label className="col-span-2 flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={form.is_hidden} onChange={(e) => setForm({ ...form, is_hidden: e.target.checked })} /> Скрытое (не показывать условие до разблокировки)
        </label>
        <button onClick={create} className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white"><Plus size={14} /> Добавить достижение</button>
      </div>

      <ul className="flex flex-col gap-2">
        {items.map((a) => (
          <li key={a.id} className="flex items-center justify-between rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800">
            <span>{a.title} <span className="text-neutral-400">({a.condition_type} ≥ {a.threshold})</span></span>
            <button onClick={() => remove(a.id)}><Trash2 size={14} className="text-neutral-400 hover:text-red-600" /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
