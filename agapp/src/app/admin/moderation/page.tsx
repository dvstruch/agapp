'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Trash2, CheckCircle } from 'lucide-react'

export default function AdminModerationPage() {
  const supabase = createClient()
  const [palettes, setPalettes] = useState<any[]>([])
  const [reports, setReports] = useState<any[]>([])

  async function load() {
    const { data: p } = await supabase
      .from('user_palettes')
      .select('id, name, is_public, created_at, profiles(nickname)')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
    setPalettes(p ?? [])

    const { data: r } = await supabase
      .from('palette_reports')
      .select('id, reason, created_at, resolved, user_palettes(id, name), profiles(nickname)')
      .eq('resolved', false)
      .order('created_at', { ascending: false })
    setReports(r ?? [])
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function removePalette(id: string) {
    if (!confirm('Удалить палитру из сообщества?')) return
    await supabase.from('user_palettes').delete().eq('id', id)
    load()
  }

  async function resolveReport(id: string) {
    await supabase.from('palette_reports').update({ resolved: true }).eq('id', id)
    load()
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Модерация</h1>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-400">Открытые жалобы ({reports.length})</h2>
        <ul className="flex flex-col gap-2">
          {reports.map((r: any) => (
            <li key={r.id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-900/10">
              <div>
                <p className="font-medium">{r.user_palettes?.name}</p>
                <p className="text-xs text-neutral-500">Причина: {r.reason} · от {r.profiles?.nickname}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => resolveReport(r.id)} className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle size={14} /> Решено</button>
                <button onClick={() => removePalette(r.user_palettes.id)} className="flex items-center gap-1 text-xs text-red-600"><Trash2 size={14} /> Удалить палитру</button>
              </div>
            </li>
          ))}
          {!reports.length && <p className="text-sm text-neutral-400">Открытых жалоб нет.</p>}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-400">Все публичные палитры</h2>
        <ul className="flex flex-col gap-2">
          {palettes.map((p: any) => (
            <li key={p.id} className="flex items-center justify-between rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800">
              <span>{p.name} <span className="text-neutral-400">— {p.profiles?.nickname}</span></span>
              <button onClick={() => removePalette(p.id)}><Trash2 size={14} className="text-neutral-400 hover:text-red-600" /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
