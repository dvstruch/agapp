'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { registerSchema } from '@/lib/zodSchemas'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = registerSchema.safeParse({ email, password, nickname })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Ошибка валидации')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { nickname },
      },
    })
    setLoading(false)
    if (signUpError) {
      setError(signUpError.message)
      return
    }
    // Никнейм из data.nickname подхватит триггер handle_new_user при желании доработать —
    // для MVP обновляем профиль явным вызовом после успешной регистрации.
    if (data.user) {
      await supabase.from('profiles').update({ nickname }).eq('id', data.user.id)
    }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-sm py-16 text-center">
        <h1 className="mb-2 text-xl font-semibold">Проверьте почту</h1>
        <p className="text-neutral-500">
          Мы отправили письмо со ссылкой для подтверждения на {email}. Перейдите по ней, чтобы завершить регистрацию.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="mb-6 text-xl font-semibold">Регистрация</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Никнейм" value={nickname} onChange={setNickname} placeholder="Будет виден в палитрах" />
        <Field label="Email" type="email" value={email} onChange={setEmail} />
        <Field label="Пароль" type="password" value={password} onChange={setPassword} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={loading}
          className="rounded-xl bg-brand-600 py-2.5 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {loading ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
        </button>
      </form>
      <p className="mt-4 text-sm text-neutral-500">
        Уже есть аккаунт?{' '}
        <Link href="/auth/login" className="font-medium text-brand-600">Войти</Link>
      </p>
    </div>
  )
}

function Field({
  label, value, onChange, type = 'text', placeholder,
}: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        required
        className="rounded-xl border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-brand-500 dark:border-neutral-700 dark:bg-neutral-900"
      />
    </label>
  )
}
