import type { Marker } from '@/lib/types'

/** Переводит hex (#rrggbb) в объект RGB. */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '')
  const bigint = parseInt(clean, 16)
  return { r: (bigint >> 16) & 255, g: (bigint >> 8) & 255, b: bigint & 255 }
}

/**
 * Евклидово расстояние в RGB-пространстве — простая, но достаточная для MVP
 * метрика "похожести" двух цветов. Полноценный Delta-E (Lab) — TODO на будущее.
 */
export function colorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2)
}

/**
 * Возвращает top-N маркеров, отсортированных по близости к заданному hex,
 * в приоритете — маркеры той же hue_group (более релевантно визуально).
 */
export function findSimilarMarkers(
  targetHex: string,
  targetHueGroup: string,
  markers: Marker[],
  limit = 6
): Marker[] {
  return [...markers]
    .map((m) => ({
      marker: m,
      distance: colorDistance(targetHex, m.hex) + (m.hue_group === targetHueGroup ? 0 : 60),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
    .map((x) => x.marker)
}

/** Группирует маркеры бренда по hue_group для отображения в модалке подбора. */
export function groupMarkersByHue(markers: Marker[]): Record<string, Marker[]> {
  return markers.reduce((acc, m) => {
    const group = acc[m.hue_group] ?? (acc[m.hue_group] = [])
    group.push(m)
    return acc
  }, {} as Record<string, Marker[]>)
}

export const HUE_GROUP_LABELS: Record<string, string> = {
  yellow: 'Жёлтые', orange: 'Оранжевые', red: 'Красные', pink: 'Розовые',
  violet: 'Фиолетовые', blue: 'Синие', green: 'Зелёные', brown: 'Коричневые',
  gray: 'Серые', black: 'Чёрные / блендеры', other: 'Другое',
}
