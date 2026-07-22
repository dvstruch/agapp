'use client'
import { useEffect, useState } from 'react'
import { X, Share, PlusSquare } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isIos() {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}
function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true
}

export function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [showIosHint, setShowIosHint] = useState(false)

  useEffect(() => {
    if (isStandalone() || localStorage.getItem('pwa_banner_dismissed') === '1') {
      setDismissed(true)
      return
    }
    if (isIos()) {
      setShowIosHint(true)
      return
    }
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const dismiss = () => {
    setDismissed(true)
    localStorage.setItem('pwa_banner_dismissed', '1')
  }

  if (dismissed || (!deferredPrompt && !showIosHint)) return null

  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-800 dark:bg-brand-900/20">
      <div className="flex-1 text-sm">
        {showIosHint ? (
          <p>
            Установите приложение на экран: нажмите{' '}
            <Share size={14} className="inline" aria-label="Поделиться" /> «Поделиться» внизу
            браузера, затем «На экран Домой»{' '}
            <PlusSquare size={14} className="inline" aria-label="На экран" />.
          </p>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p>Установите AMIGEEK.colors на экран телефона для быстрого доступа офлайн.</p>
            <button
              onClick={async () => {
                await deferredPrompt?.prompt()
                setDeferredPrompt(null)
              }}
              className="shrink-0 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              Установить
            </button>
          </div>
        )}
      </div>
      <button onClick={dismiss} aria-label="Закрыть" className="text-neutral-400 hover:text-neutral-600">
        <X size={16} />
      </button>
    </div>
  )
}
