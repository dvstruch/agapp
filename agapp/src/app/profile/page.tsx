'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useThemeStore } from '@/store/themeStore'
import { newPasswordSchema } from '@/lib/zodSchemas'
import { Trophy, Clock, Send, LogOut, Trash2 } from 'lucide-react'
import clsx from 'clsx'

const AVATAR_MAX_BYTES = 3 * 1024 * 1024 // 3 МБ
const AVATAR_ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export default function ProfilePage() {
  const supabase = createClient()
  const router = useRouter()
  const { theme, setTheme } = useThemeStore()

  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)
      setEmail(data.user?.email ?? '')
      if (!uid) return
      const { data: profile } = await supabase.from('profiles').select('nickname, avatar_url').eq('id', uid).single()
      setNickname(profile?.nickname ?? '')
      setAvatarUrl(profile?.avatar_url ?? null)
    })
  }, [supabase])

  if (!userId) {
    return (
      <div className="py-16 text-center">
        <p className="mb-3 text-neutral-500">Войдите, чтобы открыть профиль.</p>
        <Link href="/auth/login" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white">Войти</Link>
      </div>
    )
  }

  async function saveNickname() {
    await supabase.from('profiles').update({ nickname }).eq('id', userId!)
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarError(null)

    if (!AVATAR_ALLOWED_TYPES.includes(file.type)) {
      setAvatarError('Разрешены только PNG, JPEG или WebP')
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarError('Файл больше 3 МБ')
      return
    }

    setUploading(true)
    // Приведение к 256x256 webp выполняется на сервере (см. /api/avatar) через Sharp —
    // клиент лишь отправляет исходный файл, ресайз/конвертация не доверяются браузеру.
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await fetch('/api/avatar', { method: 'POST', body: formData })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        setAvatarError(`Не удалось загрузить аватар (${res.status}): ${body?.error ?? 'неизвестная ошибка'}`)
        return
      }
      const { url } = await res.json()
      setAvatarUrl(url)
    } catch (err) {
      setAvatarError('Не удалось загрузить аватар: проблема сети или сервера.')
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  async function changePassword() {
    setPasswordMsg(null)
    const parsed = newPasswordSchema.safeParse({ password: newPassword })
    if (!parsed.success) { setPasswordMsg(parsed.error.issues[0]?.message ?? 'Ошибка валидации'); return }
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setPasswordMsg(error ? error.message : 'Пароль обновлён')
    if (!error) setNewPassword('')
  }

  async function clearCache() {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations()
      for (const reg of regs) await reg.unregister()
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
    alert('Кэш очищен. Аккаунт и серверный прогресс не затронуты.')
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  async function deleteAccount() {
    // Анонимизируем публичные палитры (оставляем контент сообществу, убираем связь с личностью),
    // остальные приватные данные удаляются каскадно через FK on delete cascade из auth.users.
    await fetch('/api/account/delete', { method: 'POST' })
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-xl font-semibold">Профиль</h1>

      <div className="mb-6 flex items-center gap-4">
        <div className="relative h-16 w-16 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900">
          {avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="Аватар" className="h-full w-full object-cover" />
          )}
        </div>
        <label className="cursor-pointer rounded-xl border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700">
          {uploading ? 'Загружаем…' : 'Изменить аватар'}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
        </label>
      </div>
      {avatarError && <p className="mb-4 text-sm text-red-600">{avatarError}</p>}

      <div className="mb-6 flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Никнейм</span>
          <div className="flex gap-2">
            <input
              value={nickname} onChange={(e) => setNickname(e.target.value)}
              className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button onClick={saveNickname} className="rounded-xl border border-neutral-300 px-3 text-sm dark:border-neutral-700">Сохранить</button>
          </div>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Email</span>
          <input value={email} disabled className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900" />
        </label>
      </div>

      <div className="mb-6">
        <h2 className="mb-2 text-sm font-semibold">Тема</h2>
        <div className="flex gap-2">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t, userId)}
              className={clsx('rounded-xl border px-3 py-1.5 text-sm', theme === t ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-neutral-300 dark:border-neutral-700')}
            >
              {t === 'light' ? 'Светлая' : t === 'dark' ? 'Тёмная' : 'Системная'}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <h2 className="mb-2 text-sm font-semibold">Смена пароля</h2>
        <div className="flex gap-2">
          <input
            type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Новый пароль" className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button onClick={changePassword} className="rounded-xl bg-brand-600 px-3 text-sm font-medium text-white">Сохранить</button>
        </div>
        {passwordMsg && <p className="mt-1.5 text-sm text-neutral-500">{passwordMsg}</p>}
      </div>

      <div className="mb-6 grid grid-cols-3 gap-2">
        <Link href="/achievements" className="flex flex-col items-center gap-1 rounded-xl border border-neutral-200 p-3 text-xs dark:border-neutral-800"><Trophy size={18} />Достижения</Link>
        <Link href="/recent" className="flex flex-col items-center gap-1 rounded-xl border border-neutral-200 p-3 text-xs dark:border-neutral-800"><Clock size={18} />Недавние</Link>
        <Link href="/feedback" className="flex flex-col items-center gap-1 rounded-xl border border-neutral-200 p-3 text-xs dark:border-neutral-800"><Send size={18} />Обратная связь</Link>
      </div>

      <div className="flex flex-col gap-2 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <button onClick={clearCache} className="rounded-xl border border-neutral-300 py-2 text-sm dark:border-neutral-700">Очистить кэш</button>
        <button onClick={signOut} className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 py-2 text-sm dark:border-neutral-700">
          <LogOut size={15} /> Выйти
        </button>
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm text-red-600">
            <Trash2 size={15} /> Удалить аккаунт
          </button>
        ) : (
          <div className="rounded-xl border border-red-300 p-3 text-sm dark:border-red-900">
            <p className="mb-2">Это действие необратимо. Удалить аккаунт?</p>
            <div className="flex gap-2">
              <button onClick={deleteAccount} className="rounded-lg bg-red-600 px-3 py-1.5 text-white">Да, удалить</button>
              <button onClick={() => setConfirmDelete(false)} className="rounded-lg border border-neutral-300 px-3 py-1.5 dark:border-neutral-700">Отмена</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
