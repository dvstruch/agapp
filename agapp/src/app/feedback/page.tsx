'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Send } from 'lucide-react'

export default function FeedbackPage() {
  const supabase = createClient()
  const [telegramUrl, setTelegramUrl] = useState('https://t.me/amigeek_colors')

  useEffect(() => {
    supabase.from('app_settings').select('feedback_telegram_url').single().then(({ data }) => {
      if (data) setTelegramUrl(data.feedback_telegram_url)
    })
  }, [supabase])

  return (
    <div className="mx-auto max-w-sm py-10 text-center">
      <h1 className="mb-2 text-xl font-semibold">Обратная связь</h1>
      <p className="mb-6 text-neutral-500">
        Нашли ошибку в раскраске, есть идея или вопрос? Напишите нам напрямую в Telegram —
        отвечаем быстро.
      </p>
      <a
        href={telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700"
      >
        <Send size={16} /> Написать в Telegram
      </a>
    </div>
  )
}
