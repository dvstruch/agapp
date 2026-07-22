import { NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'

/**
 * Пересчитывает прогресс всех достижений текущего пользователя и разблокирует те,
 * что достигли порога. Вызывается best-effort после ключевых действий
 * (добавление раскраски, смена статуса страницы, создание/публикация палитры, лайк).
 * Для MVP пересчёт делается "в лоб" по количеству записей — простая и надёжная модель,
 * которую легко расширять новыми condition_type в будущем.
 */
export async function POST() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const [
    { count: booksAdded },
    { count: pagesInProgress },
    { count: pagesCompleted },
    { count: palettesCreated },
    { count: palettesPublished },
    { count: favoritesCount },
  ] = await Promise.all([
    supabase.from('user_coloring_books').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('user_page_progress').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'in_progress'),
    supabase.from('user_page_progress').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'completed'),
    supabase.from('user_palettes').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('user_palettes').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_public', true),
    supabase.from('favorites').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
  ])

  // Лайки на палитрах пользователя — максимум по одной палитре
  const { data: myPalettes } = await supabase.from('user_palettes').select('id').eq('user_id', user.id)
  let maxLikesOnOnePalette = 0
  if (myPalettes?.length) {
    const { data: likeRows } = await supabase
      .from('palette_likes')
      .select('palette_id')
      .in('palette_id', myPalettes.map((p) => p.id))
    const counts: Record<string, number> = {}
    likeRows?.forEach((r) => { counts[r.palette_id] = (counts[r.palette_id] ?? 0) + 1 })
    maxLikesOnOnePalette = Math.max(0, ...Object.values(counts))
  }

  // Раскраски, завершённые на 100% (все published-страницы = completed)
  const { data: myBooks } = await supabase.from('user_coloring_books').select('book_id').eq('user_id', user.id)
  let booksCompleted = 0
  for (const { book_id } of myBooks ?? []) {
    const { data: pages } = await supabase.from('pages').select('id').eq('book_id', book_id).eq('status', 'published')
    if (!pages?.length) continue
    const { count: doneCount } = await supabase
      .from('user_page_progress')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .in('page_id', pages.map((p) => p.id))
    if (doneCount === pages.length) booksCompleted += 1
  }

  const progressByType: Record<string, number> = {
    books_added: booksAdded ?? 0,
    pages_in_progress: pagesInProgress ?? 0,
    pages_completed: pagesCompleted ?? 0,
    palettes_created: palettesCreated ?? 0,
    palettes_published: palettesPublished ?? 0,
    palette_likes: maxLikesOnOnePalette,
    books_completed: booksCompleted,
    favorites_count: favoritesCount ?? 0,
  }

  const { data: definitions } = await supabase
    .from('achievements_definitions')
    .select('id, condition_type, threshold')

  const unlocked: string[] = []
  for (const def of definitions ?? []) {
    const progress = progressByType[def.condition_type] ?? 0
    const unlockedAt = progress >= def.threshold ? new Date().toISOString() : null
    const { data: existing } = await supabase
      .from('user_achievements')
      .select('unlocked_at')
      .eq('user_id', user.id)
      .eq('achievement_id', def.id)
      .maybeSingle()

    await supabase.from('user_achievements').upsert({
      user_id: user.id,
      achievement_id: def.id,
      progress,
      unlocked_at: existing?.unlocked_at ?? unlockedAt,
    })
    if (!existing?.unlocked_at && unlockedAt) unlocked.push(def.id)
  }

  return NextResponse.json({ unlocked })
}
