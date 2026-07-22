'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { ColoringBook, Page, PurchaseLink } from '@/lib/types'
import { Plus, Trash2, ArrowLeft } from 'lucide-react'

export default function AdminBookDetail() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()

  const [book, setBook] = useState<ColoringBook | null>(null)
  const [links, setLinks] = useState<PurchaseLink[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [newLink, setNewLink] = useState({ label: '', url: '' })
  const [uploading, setUploading] = useState(false)

  async function load() {
    const { data: b } = await supabase.from('coloring_books').select('*').eq('id', id).single()
    setBook(b)
    const { data: l } = await supabase.from('coloring_book_purchase_links').select('*').eq('book_id', id).order('sort_order')
    setLinks(l ?? [])
    const { data: p } = await supabase.from('pages').select('*').eq('book_id', id).order('page_number')
    setPages(p ?? [])
  }
  useEffect(() => { load() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function saveField(field: keyof ColoringBook, value: any) {
    setBook((b) => (b ? { ...b, [field]: value } : b))
    await supabase.from('coloring_books').update({ [field]: value }).eq('id', id)
  }

  async function uploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('book_id', id)
    try {
      const res = await fetch('/api/admin/books/cover', { method: 'POST', body: fd })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        alert(`Не удалось загрузить обложку (${res.status}): ${body?.error ?? 'неизвестная ошибка'}`)
        return
      }
      const { url } = await res.json()
      setBook((b) => (b ? { ...b, cover_url: url } : b))
    } catch (err) {
      alert('Не удалось загрузить обложку: проблема сети или сервера.')
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  async function addLink() {
    if (!newLink.label || !newLink.url) return
    await supabase.from('coloring_book_purchase_links').insert({ book_id: id, label: newLink.label, url: newLink.url, sort_order: links.length })
    setNewLink({ label: '', url: '' })
    load()
  }
  async function removeLink(linkId: string) {
    await supabase.from('coloring_book_purchase_links').delete().eq('id', linkId)
    load()
  }

  async function addPage() {
    const nextNumber = (pages[pages.length - 1]?.page_number ?? 0) + 1
    const { data } = await supabase.from('pages').insert({ book_id: id, page_number: nextNumber, status: 'draft', sort_order: nextNumber }).select('id').single()
    if (data) router.push(`/admin/books/${id}/pages/${data.id}`)
  }

  async function deleteBook() {
    if (!confirm('Удалить раскраску вместе со всеми страницами? Действие необратимо.')) return
    await supabase.from('coloring_books').delete().eq('id', id)
    router.push('/admin/books')
  }

  if (!book) return <p className="text-sm text-neutral-500">Загрузка…</p>

  return (
    <div>
      <Link href="/admin/books" className="mb-4 flex items-center gap-1.5 text-sm text-neutral-500"><ArrowLeft size={15} /> К списку раскрасок</Link>

      <div className="mb-8 flex gap-6">
        <div className="relative h-40 w-32 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
          {book.cover_url && <img src={book.cover_url} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="flex-1 space-y-2">
          <input value={book.title} onChange={(e) => saveField('title', e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium dark:border-neutral-700 dark:bg-neutral-900" />
          <textarea value={book.description ?? ''} onChange={(e) => saveField('description', e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <div className="flex items-center gap-3">
            <select value={book.status} onChange={(e) => saveField('status', e.target.value)} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
              <option value="draft">Черновик</option>
              <option value="published">Опубликовано</option>
              <option value="hidden">Скрыто</option>
            </select>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={book.is_new} onChange={(e) => saveField('is_new', e.target.checked)} /> Новинка
            </label>
            <label className="cursor-pointer text-sm text-brand-600">
              {uploading ? 'Загрузка…' : 'Загрузить обложку'}
              <input type="file" accept="image/*" onChange={uploadCover} className="hidden" />
            </label>
          </div>
          <button onClick={deleteBook} className="text-sm text-red-600">Удалить раскраску</button>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-400">Ссылки «Где купить»</h2>
        <ul className="mb-3 flex flex-col gap-2">
          {links.map((l) => (
            <li key={l.id} className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800">
              <span>{l.label} — {l.url}</span>
              <button onClick={() => removeLink(l.id)}><Trash2 size={14} className="text-neutral-400 hover:text-red-600" /></button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input placeholder="Label (Ozon)" value={newLink.label} onChange={(e) => setNewLink({ ...newLink, label: e.target.value })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <input placeholder="URL" value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} className="flex-1 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <button onClick={addLink} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white">Добавить</button>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase text-neutral-400">Страницы</h2>
          <button onClick={addPage} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white"><Plus size={14} /> Добавить страницу</button>
        </div>
        <ul className="flex flex-col gap-2">
          {pages.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/books/${id}/pages/${p.id}`} className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800">
                <span>№{p.page_number} {p.title}</span>
                <span className="text-xs text-neutral-400">{p.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
