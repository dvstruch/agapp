'use client'
import { useState } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { Maximize2, Minimize2 } from 'lucide-react'

/**
 * Просмотрщик примера работы: pinch-to-zoom, double-tap zoom, drag/pan, fullscreen.
 * best-effort защита: контекстное меню и drag изображения отключены, поверх — полупрозрачный watermark.
 */
export function PageImageViewer({
  pageId,
  watermarkText,
}: {
  pageId: string
  watermarkText: string
}) {
  const [fullscreen, setFullscreen] = useState(false)
  // preview грузится сразу; full — только при входе в fullscreen/активный зум, чтобы не тратить трафик зря
  const [variant, setVariant] = useState<'preview' | 'full'>('preview')

  const src = `/api/images/${pageId}?variant=${variant}`

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-black'
          : 'relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900'
      }
    >
      <TransformWrapper
        initialScale={1}
        minScale={1}
        maxScale={5}
        doubleClick={{ mode: 'zoomIn' }}
        onZoomStart={() => setVariant('full')}
      >
        <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full">
          <div className="protected-image-wrapper h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt="Пример работы"
              className="protected-image h-full w-full object-contain"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
            />
            <div className="watermark-overlay">{watermarkText}</div>
          </div>
        </TransformComponent>
      </TransformWrapper>

      <button
        onClick={() => setFullscreen((v) => !v)}
        aria-label={fullscreen ? 'Свернуть' : 'На весь экран'}
        className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white"
      >
        {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
    </div>
  )
}
