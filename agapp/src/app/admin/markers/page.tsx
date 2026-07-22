'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Marker, MarkerBrand, HueGroup } from '@/lib/types'
import { HUE_GROUP_LABELS } from '@/lib/colorUtils'
import { Plus, Trash2 } from 'lucide-react'

const HUE_OPTIONS = Object.keys(HUE_GROUP_LABELS) as HueGroup[]

export default function AdminMarkersPage() {
  const supabase = createClient()
  const [brands, setBrands] = useState<MarkerBrand[]>([])
  const [activeBrandId, setActiveBrandId] = useState<string | null>(null)
  const [markers, setMarkers] = useState<Marker[]>([])
  const [newBrand, setNewBrand] = useState('')
  const [newMarker, setNewMarker] = useState({ code: '', name: '', hex: '#000000', hue_group: 'other' as HueGroup })

  async function loadBrands() {
    const { data } = await supabase.from('marker_brands').select('*').order('sort_order')
    setBrands(data ?? [])
    if (data?.length && !activeBrandId) setActiveBrandId(data[0].id)
  }
  useEffect(() => { loadBrands() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadMarkers() {
    if (!activeBrandId) return
    const { data } = await supabase.from('markers').select('*').eq('brand_id', activeBrandId).order('sort_order')
    setMarkers(data ?? [])
  }
  useEffect(() => { loadMarkers() }, [activeBrandId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function addBrand() {
    if (!newBrand.trim()) return
    await supabase.from('marker_brands').insert({ name: newBrand.trim(), sort_order: brands.length })
    setNewBrand('')
    loadBrands()
  }
  async function removeBrand(id: string) {
    if (!confirm('Удалить бренд вместе со всеми его маркерами?')) return
    await supabase.from('marker_brands').delete().eq('id', id)
    if (activeBrandId === id) setActiveBrandId(null)
    loadBrands()
  }

  async function addMarker() {
    if (!activeBrandId || !newMarker.code) return
    await supabase.from('markers').insert({ brand_id: activeBrandId, ...newMarker, sort_order: markers.length })
    setNewMarker({ code: '', name: '', hex: '#000000', hue_group: 'other' })
    loadMarkers()
  }
  async function removeMarker(id: string) {
    await supabase.from('markers').delete().eq('id', id)
    loadMarkers()
  }

  async function updateMarker(id: string, patch: Partial<Pick<Marker, 'hex' | 'code' | 'name' | 'hue_group'>>) {
    setMarkers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
    await supabase.from('markers').update(patch).eq('id', id)
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">База маркеров</h1>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-400">Бренды</h2>
        <div className="mb-3 flex flex-wrap gap-2">
          {brands.map((b) => (
            <button
              key={b.id}
              onClick={() => setActiveBrandId(b.id)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm ${activeBrandId === b.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-neutral-300 dark:border-neutral-700'}`}
            >
              {b.name}
              <Trash2 size={12} className="text-neutral-400 hover:text-red-600" onClick={(e) => { e.stopPropagation(); removeBrand(b.id) }} />
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input placeholder="Новый бренд" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
          <button onClick={addBrand} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white">Добавить бренд</button>
        </div>
      </section>

      {activeBrandId && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-400">Маркеры</h2>
          <ul className="mb-4 flex flex-col gap-2">
            {markers.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                <input type="color" value={m.hex} onChange={(e) => updateMarker(m.id, { hex: e.target.value })} className="h-7 w-9 rounded border border-neutral-200 dark:border-neutral-700" aria-label="Изменить цвет" />
                <input value={m.code} onChange={(e) => updateMarker(m.id, { code: e.target.value })} className="w-20 rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-sm font-medium dark:border-neutral-700" />
                <input value={m.name ?? ''} onChange={(e) => updateMarker(m.id, { name: e.target.value })} className="flex-1 rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-sm dark:border-neutral-700" />
                <select value={m.hue_group} onChange={(e) => updateMarker(m.id, { hue_group: e.target.value as HueGroup })} className="rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-xs dark:border-neutral-700">
                  {HUE_OPTIONS.map((h) => <option key={h} value={h}>{HUE_GROUP_LABELS[h]}</option>)}
                </select>
                <button onClick={() => removeMarker(m.id)}><Trash2 size={14} className="text-neutral-400 hover:text-red-600" /></button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-neutral-300 p-3 dark:border-neutral-700">
            <input placeholder="Код" value={newMarker.code} onChange={(e) => setNewMarker({ ...newMarker, code: e.target.value })} className="w-24 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
            <input placeholder="Название" value={newMarker.name} onChange={(e) => setNewMarker({ ...newMarker, name: e.target.value })} className="w-32 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900" />
            <input type="color" value={newMarker.hex} onChange={(e) => setNewMarker({ ...newMarker, hex: e.target.value })} className="h-8 w-10 rounded" />
            <select value={newMarker.hue_group} onChange={(e) => setNewMarker({ ...newMarker, hue_group: e.target.value as HueGroup })} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
              {HUE_OPTIONS.map((h) => <option key={h} value={h}>{HUE_GROUP_LABELS[h]}</option>)}
            </select>
            <button onClick={addMarker} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white"><Plus size={14} /> Добавить</button>
          </div>
        </section>
      )}
    </div>
  )
}
