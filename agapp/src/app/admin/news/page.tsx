'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import ReactMarkdown from 'react-markdown'
import type { NewsItem } from '@/lib/types'
import { newsAdminSchema } from '@/lib/zodSchemas'
import { Plus, Trash2 } from 'lucide-react'

export default function AdminNewsPage() {
  const supabase = createClient()
  const [items, setItems] = useState<NewsItem[]>([])
  const [editing, setEditing] = useState<NewsItem | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    const { data } = await supabase.from('news').select('*').order('created_at', { ascending: false })
    setItems((data as NewsItem[]) ?? [])
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function startNew() {
    setEditing({ id: '', title: '', cover_url: null, content_md: '', status: 'draft', published_at: null })
    setError(null)
  }

  async function save() {
    if (!editing) return
    const parsed = newsAdminSchema.safeParse(editing)
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Ошибка валидации'); return }

    if (editing.id) {
      await supabase.from('news').update({
        title: editing.title, content_md: editing.content_md, status: editing.status,
        published_at: editing.status === 'published' ? (editing.published_at ?? new Date().toISOString()) : editing.published_at,
      }).eq('id', editing.id)
    } else {
      await supabase.from('news').insert({
        title: editing.title, content_md: editing.content_md, status: editing.status,
        published_at: editing.status === 'published' ? new Date().toISOString() : null,
      })
    }
    setEditing(null)
    setError(null)
    load()
  }

  async function remove(id: string) {
    if (!confirm('Удалить новость?')) return
    await supabase.from('news').delete().eq('id', id)
    load()
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Новости</h1>
        <button onClick={startNew} className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-medium text-white"><Plus size={16} /> Добавить</button>
      </div>

      {editing && (
        <div className="mb-6 grid gap-3 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <input placeholder="Заголовок" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
            <textarea
              placeholder="Текст (поддерживается markdown: **жирный**, *курсив*, - списки, [ссылка](url))"
              value={editing.content_md}
              onChange={(e) => setEditing({ ...editing, content_md: e.target.value })}
              rows={10}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as any })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
              <option value="draft">Черновик</option>
              <option value="published">Опубликовано</option>
              <option value="hidden">Скрыто</option>
            </select>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={save} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white">Сохранить</button>
              <button onClick={() => setEditing(null)} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700">Отмена</button>
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase text-neutral-400">Превью</p>
            <div className="prose prose-sm max-w-none rounded-lg border border-neutral-200 p-3 dark:prose-invert dark:border-neutral-800">
              {/* react-markdown по умолчанию не выполняет вставленный HTML — безопасно для пользовательского markdown */}
              <ReactMarkdown>{editing.content_md || '*Пусто*'}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {items.map((n) => (
          <li key={n.id} className="flex items-center justify-between rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
            <button onClick={() => setEditing(n)} className="text-left text-sm font-medium">{n.title}</button>
            <div className="flex items-center gap-3">
              <span className="text-xs text-neutral-400">{n.status}</span>
              <button onClick={() => remove(n.id)}><Trash2 size={14} className="text-neutral-400 hover:text-red-600" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
