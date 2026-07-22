'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AppSettings } from '@/lib/types'

export default function AdminSettingsPage() {
  const supabase = createClient()
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    supabase.from('app_settings').select('*').single().then(({ data }) => setSettings(data))
  }, [supabase])

  async function save() {
    if (!settings) return
    await supabase.from('app_settings').update(settings).eq('id', 1)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!settings) return <p className="text-sm text-neutral-500">Загрузка…</p>

  return (
    <div className="max-w-lg">
      <h1 className="mb-6 text-xl font-semibold">Настройки приложения</h1>
      <div className="flex flex-col gap-4">
        <Field label="Название приложения" value={settings.app_name} onChange={(v) => setSettings({ ...settings, app_name: v })} />
        <Field label="Telegram для обратной связи" value={settings.feedback_telegram_url} onChange={(v) => setSettings({ ...settings, feedback_telegram_url: v })} />
        <Field label="Текст водяного знака на изображениях" value={settings.watermark_text} onChange={(v) => setSettings({ ...settings, watermark_text: v })} />
        <Field label="SEO meta title" value={settings.seo_meta_title} onChange={(v) => setSettings({ ...settings, seo_meta_title: v })} />
        <Field label="URL логотипа (необязательно)" value={settings.logo_url ?? ''} onChange={(v) => setSettings({ ...settings, logo_url: v })} />
        <button onClick={save} className="self-start rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white">
          {saved ? 'Сохранено ✓' : 'Сохранить'}
        </button>
      </div>
    </div>
  )
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="rounded-xl border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900" />
    </label>
  )
}
