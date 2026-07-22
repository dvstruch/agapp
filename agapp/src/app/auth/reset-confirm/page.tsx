'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { newPasswordSchema } from '@/lib/zodSchemas'

export default function ResetConfirmPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = newPasswordSchema.safeParse({ password })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Ошибка валидации')
      return
    }
    const supabase = createClient()
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setError(updateError.message)
      return
    }
    setDone(true)
    setTimeout(() => router.push('/'), 1500)
  }

  if (done) {
    return (
      <div className="mx-auto max-w-sm py-16 text-center">
        <h1 className="text-xl font-semibold">Пароль обновлён</h1>
        <p className="mt-2 text-neutral-500">Перенаправляем на главную…</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="mb-6 text-xl font-semibold">Новый пароль</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Пароль</span>
          <input
            type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="rounded-xl bg-brand-600 py-2.5 font-medium text-white hover:bg-brand-700">
          Сохранить пароль
        </button>
      </form>
    </div>
  )
}
