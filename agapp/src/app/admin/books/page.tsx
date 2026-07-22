'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { bookAdminSchema } from '@/lib/zodSchemas'
import type { ColoringBook } from '@/lib/types'
import { Plus } from 'lucide-react'

export default function AdminBooksPage() {
  const supabase = createClient()
  const [books, setBooks] = useState<ColoringBook[]>([])
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ slug: '', title: '', description: '', status: 'draft' as const, is_new: false })
  const [error, setError] = useState<string | null>(null)

  async function load() {
    const { data } = await supabase.from('coloring_books').select('*').order('sort_order')
    setBooks((data as ColoringBook[]) ?? [])
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    const parsed = bookAdminSchema.safeParse(form)
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Ошибка валидации'); return }
    const { error: insertErr } = await supabase.from('coloring_books').insert(form)
    if (insertErr) { setError(insertErr.message.includes('duplicate') ? 'Такой slug уже занят' : insertErr.message); return }
    setForm({ slug: '', title: '', description: '', status: 'draft', is_new: false })
    setCreating(false)
    setError(null)
    load()
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Раскраски</h1>
        <button onClick={() => setCreating((v) => !v)} className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-medium text-white">
          <Plus size={16} /> Добавить
        </button>
      </div>

      {creating && (
        <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
          <input placeholder="Название" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <input placeholder="slug (латиницей, напр. kosmicheskiy-strannik)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <textarea placeholder="Описание" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <div className="flex items-center gap-3">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
              <option value="draft">Черновик</option>
              <option value="published">Опубликовано</option>
              <option value="hidden">Скрыто</option>
            </select>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={form.is_new} onChange={(e) => setForm({ ...form, is_new: e.target.checked })} />
              Новинка
            </label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={create} className="self-start rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white">Создать</button>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {books.map((b) => (
          <li key={b.id}>
            <Link href={`/admin/books/${b.id}`} className="flex items-center justify-between rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
              <span className="text-sm font-medium">{b.title} <span className="text-neutral-400">/{b.slug}</span></span>
              <span className="text-xs text-neutral-400">{b.status}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
