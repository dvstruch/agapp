'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { resetRequestSchema } from '@/lib/zodSchemas'

export default function ResetRequestPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = resetRequestSchema.safeParse({ email })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Ошибка валидации')
      return
    }
    const supabase = createClient()
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-confirm`,
    })
    // Не раскрываем, существует ли email в базе — всегда показываем успех.
    setSent(true)
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-sm py-16 text-center">
        <h1 className="mb-2 text-xl font-semibold">Проверьте почту</h1>
        <p className="text-neutral-500">Если аккаунт с таким email существует, мы отправили ссылку для восстановления пароля.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="mb-6 text-xl font-semibold">Восстановление пароля</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Email</span>
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="rounded-xl bg-brand-600 py-2.5 font-medium text-white hover:bg-brand-700">
          Отправить ссылку
        </button>
      </form>
    </div>
  )
}
