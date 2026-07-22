'use client'
import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { PaletteTab } from './PaletteTab'
import { CommunityPalettesTab } from './CommunityPalettesTab'

type Tab = 'palette' | 'community'

export function PaletteTabs({
  pageId, userId, bookSlug, pageNumber,
}: { pageId: string; userId: string | null; bookSlug: string; pageNumber: number }) {
  const [tab, setTab] = useState<Tab>('palette')

  useEffect(() => {
    // Если по ссылке прилетел якорь на конкретную палитру сообщества (см. "Скопировать ссылку"),
    // сразу открываем вкладку сообщества, чтобы её было видно.
    if (window.location.hash.startsWith('#palette-')) setTab('community')
  }, [])

  const TABS: { value: Tab; label: string }[] = [
    { value: 'palette', label: 'Палитра' },
    { value: 'community', label: 'Палитры сообщества' },
  ]

  return (
    <div>
      <div className="mb-4 flex gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={clsx(
              'flex-1 rounded-lg py-1.5 text-xs font-medium sm:text-sm',
              tab === t.value ? 'bg-white shadow-sm dark:bg-neutral-800' : 'text-neutral-500'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'palette' && <PaletteTab pageId={pageId} userId={userId} bookSlug={bookSlug} pageNumber={pageNumber} />}
      {tab === 'community' && <CommunityPalettesTab pageId={pageId} userId={userId} />}
    </div>
  )
}
