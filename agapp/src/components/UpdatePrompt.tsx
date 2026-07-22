'use client'
import { useEffect, useState } from 'react'

/**
 * Слушает обновление service worker'а (next-pwa/Workbox регистрирует его в public/sw.js).
 * Когда появляется новый воркер в состоянии 'waiting', показываем баннер "Доступна новая версия".
 */
export function UpdatePrompt() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return
      if (reg.waiting) {
        setWaitingWorker(reg.waiting)
        setVisible(true)
      }
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing
        newWorker?.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setWaitingWorker(newWorker)
            setVisible(true)
          }
        })
      })
    })
  }, [])

  const handleUpdate = () => {
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' })
    waitingWorker?.addEventListener('statechange', (e) => {
      if ((e.target as ServiceWorker).state === 'activated') window.location.reload()
    })
  }

  if (!visible) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
      <span className="text-sm">Доступна новая версия приложения</span>
      <button
        onClick={handleUpdate}
        className="rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
      >
        Обновить
      </button>
    </div>
  )
}
