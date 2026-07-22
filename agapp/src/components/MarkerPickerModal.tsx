'use client'
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/analytics'
import type { Marker, MarkerBrand, OfficialColor } from '@/lib/types'
import { findSimilarMarkers, groupMarkersByHue, HUE_GROUP_LABELS } from '@/lib/colorUtils'
import { X } from 'lucide-react'

export function MarkerPickerModal({
  officialColor,
  userId,
  onClose,
  onSelected,
}: {
  officialColor: OfficialColor
  userId: string | null
  onClose: () => void
  onSelected: (marker: Marker) => void
}) {
  const supabase = createClient()
  const [brands, setBrands] = useState<MarkerBrand[]>([])
  const [brandId, setBrandId] = useState<string | null>(null)
  const [markers, setMarkers] = useState<Marker[]>([])
  const [activeHue, setActiveHue] = useState(officialColor.hue_group)

  useEffect(() => {
    supabase.from('marker_brands').select('id, name, sort_order').order('sort_order').then(({ data }) => {
      setBrands(data ?? [])
      if (data?.[0]) setBrandId(data[0].id)
    })
  }, [supabase])

  useEffect(() => {
    if (!brandId) return
    supabase
      .from('markers')
      .select('id, brand_id, code, name, hex, hue_group, sort_order')
      .eq('brand_id', brandId)
      .order('sort_order')
      .then(({ data }) => setMarkers(data ?? []))
  }, [brandId, supabase])

  const grouped = useMemo(() => groupMarkersByHue(markers), [markers])
  const similar = useMemo(
    () => findSimilarMarkers(officialColor.hex, officialColor.hue_group, markers, 6),
    [markers, officialColor]
  )

  async function selectMarker(marker: Marker) {
    const brandName = brands.find((b) => b.id === marker.brand_id)?.name
    trackEvent('marker_brand_selected', { brand: brandName, marker_code: marker.code })
    if (userId) {
      await supabase
        .from('user_marker_selections')
        .upsert({ user_id: userId, official_color_id: officialColor.id, marker_id: marker.id, updated_at: new Date().toISOString() })
    }
    onSelected(marker)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl dark:bg-neutral-950"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-md border" style={{ backgroundColor: officialColor.hex }} />
            <h2 className="font-semibold">Подобрать маркер к {officialColor.code}</h2>
          </div>
          <button onClick={onClose} aria-label="Закрыть"><X size={18} /></button>
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto">
          {brands.map((b) => (
            <button
              key={b.id}
              onClick={() => setBrandId(b.id)}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-sm ${brandId === b.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-neutral-300 dark:border-neutral-700'}`}
            >
              {b.name}
            </button>
          ))}
        </div>

        {similar.length > 0 && (
          <div className="mb-5">
            <h3 className="mb-2 text-xs font-semibold uppercase text-neutral-400">Похожие цвета</h3>
            <div className="flex flex-wrap gap-2">
              {similar.map((m) => (
                <MarkerChip key={m.id} marker={m} onClick={() => selectMarker(m)} />
              ))}
            </div>
          </div>
        )}

        <div className="mb-3 flex gap-2 overflow-x-auto">
          {Object.keys(grouped).map((hue) => (
            <button
              key={hue}
              onClick={() => setActiveHue(hue as any)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs ${activeHue === hue ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'bg-neutral-100 dark:bg-neutral-800'}`}
            >
              {HUE_GROUP_LABELS[hue] ?? hue}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {(grouped[activeHue] ?? []).map((m) => (
            <MarkerChip key={m.id} marker={m} onClick={() => selectMarker(m)} />
          ))}
          {!(grouped[activeHue] ?? []).length && (
            <p className="text-sm text-neutral-400">В этой группе пока нет маркеров у выбранного бренда.</p>
          )}
        </div>
      </div>
    </div>
  )
}

function MarkerChip({ marker, onClick }: { marker: Marker; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 rounded-xl border border-neutral-200 px-2.5 py-1.5 text-xs hover:border-brand-400 dark:border-neutral-700"
    >
      <span className="h-4 w-4 rounded border" style={{ backgroundColor: marker.hex }} />
      <span className="font-medium">{marker.code}</span>
      {marker.name && <span className="text-neutral-400">{marker.name}</span>}
    </button>
  )
}
