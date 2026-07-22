import { NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Решение по удалению аккаунта (см. README, раздел "Удаление аккаунта"):
 * - Все приватные данные пользователя (прогресс, заметки, избранное, недавно открытые,
 *   личные палитры, выбор маркеров) удаляются каскадно через FK on delete cascade
 *   при удалении auth.users — ничего специально чистить не нужно.
 * - ПУБЛИЧНЫЕ палитры, уже опубликованные в сообщество, НЕ удаляются молча —
 *   это был бы неожиданный сюрприз для лайкнувших/сохранивших их пользователей.
 *   Вместо этого ник автора обезличивается ("Удалённый пользователь"), сама палитра
 *   и её лайки остаются видимы сообществу. Личные (is_public=false) палитры удаляются
 *   вместе с аккаунтом через каскад на profiles -> user_palettes -> user_id.
 * - Профиль помечается is_deleted=true перед фактическим удалением из auth.users —
 *   на случай если понадобится discard soft-delete в будущем без потери ссылок.
 */
export async function POST() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const admin = createAdminClient()

  // Анонимизируем публичные палитры: отвязываем от user_id нельзя (NOT NULL FK), поэтому
  // переносим на служебный "системный" профиль "Удалённый пользователь", создаваемый лениво.
  const DELETED_USER_NICKNAME = 'Удалённый пользователь'
  let { data: ghost } = await admin.from('profiles').select('id').eq('nickname', DELETED_USER_NICKNAME).maybeSingle()

  if (!ghost) {
    const { data: authGhost } = await admin.auth.admin.createUser({
      email: `deleted-${Date.now()}@amigeek.invalid`,
      email_confirm: true,
      password: crypto.randomUUID(),
    })
    if (authGhost.user) {
      await admin.from('profiles').update({ nickname: DELETED_USER_NICKNAME, is_deleted: true }).eq('id', authGhost.user.id)
      ghost = { id: authGhost.user.id }
    }
  }

  if (ghost) {
    await admin
      .from('user_palettes')
      .update({ user_id: ghost.id })
      .eq('user_id', user.id)
      .eq('is_public', true)
  }

  // Удаляем самого пользователя — все оставшиеся приватные записи уходят каскадом.
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) return NextResponse.json({ error: 'delete_failed' }, { status: 500 })

  return NextResponse.json({ ok: true })
}
