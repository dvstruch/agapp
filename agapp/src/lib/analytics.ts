declare global {
  interface Window {
    ym?: (counterId: number, action: 'reachGoal', target: string, params?: Record<string, unknown>) => void
  }
}

/**
 * Отправляет цель (goal) в Яндекс.Метрику, если счётчик подключён (см. Analytics.tsx).
 * Best-effort: если ym недоступен (не задан ID, скрипт не успел загрузиться, adblock) —
 * тихо ничего не делает, не должно ломать UX.
 *
 * Используется в ключевых местах для отслеживания того, что требует раздел 16 ТЗ:
 * какие раскраски/страницы ответов открывают, какие палитры лайкают, какие бренды
 * маркеров чаще выбирают.
 */
export function trackEvent(name: string, params?: Record<string, unknown>) {
  const counterId = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID
  if (!counterId || typeof window === 'undefined' || !window.ym) return
  window.ym(Number(counterId), 'reachGoal', name, params)
}
