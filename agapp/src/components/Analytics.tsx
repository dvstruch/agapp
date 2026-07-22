'use client'
import Script from 'next/script'

/**
 * Базовая аналитика (раздел 16 ТЗ): подключаем Яндекс.Метрику по счётчику из env.
 * Если NEXT_PUBLIC_YANDEX_METRICA_ID не задан — компонент ничего не рендерит,
 * это ожидаемо для локальной разработки и не ломает сборку.
 * Дополнительные внутренние события (какие раскраски/страницы/палитры/бренды маркеров
 * смотрят чаще) отправляются через trackEvent() из src/lib/analytics.ts в ключевых
 * местах приложения — их видно в Метрике как цели (goals) с тем же именем.
 */
export function Analytics() {
  const counterId = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID
  if (!counterId) return null

  return (
    <>
      <Script id="yandex-metrica" strategy="afterInteractive">
        {`
          (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
          m[i].l=1*new Date();
          for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
          k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
          (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
          ym(${counterId}, "init", { clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:true });
        `}
      </Script>
      <noscript>
        <div>
          <img
            src={`https://mc.yandex.ru/watch/${counterId}`}
            style={{ position: 'absolute', left: '-9999px' }}
            alt=""
          />
        </div>
      </noscript>
    </>
  )
}
