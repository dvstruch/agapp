import { NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Прокси для приватных изображений страниц раскраски.
 *
 * Почему прокси, а не просто signed URL, отдаваемый клиенту напрямую:
 * signed URL из Supabase Storage всё равно раскрывает прямой путь к оригиналу
 * в bucket, который легко скопировать и расшарить в обход авторизации/сессии.
 * Проксируя байты через собственный route handler под нашим доменом, мы:
 *   1) проверяем сессию и статус страницы при КАЖДОМ запросе,
 *   2) не даём прямой ссылке "утечь" наружу (Network tab покажет только /api/images/...),
 *   3) можем добавить rate-limit / логирование на этом единственном "бутылочном горлышке".
 * Это best-effort защита, не абсолютная (см. README, раздел "Защита изображений").
 */
export async function GET(
  request: Request,
  { params }: { params: { pageId: string } }
) {
  const { searchParams } = new URL(request.url)
  const variant = (searchParams.get('variant') ?? 'preview') as 'thumbnail' | 'preview' | 'full'

  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: page } = await supabase
    .from('pages')
    .select('id, status, thumbnail_path, preview_path, full_path')
    .eq('id', params.pageId)
    .maybeSingle()

  if (!page || page.status !== 'published') {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const pathMap = { thumbnail: page.thumbnail_path, preview: page.preview_path, full: page.full_path } as const
  const path = pathMap[variant]
  if (!path) return NextResponse.json({ error: 'no_image' }, { status: 404 })

  const admin = createAdminClient()
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'pages'
  const { data: signed, error } = await admin.storage.from(bucket).createSignedUrl(path, 60)
  if (error || !signed) return NextResponse.json({ error: 'storage_error' }, { status: 500 })

  const imageResponse = await fetch(signed.signedUrl)
  if (!imageResponse.ok) return NextResponse.json({ error: 'fetch_failed' }, { status: 502 })

  const buffer = await imageResponse.arrayBuffer()
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': imageResponse.headers.get('Content-Type') ?? 'image/webp',
      // Кэшируем на стороне клиента/SW для офлайн-доступа к уже открытым страницам,
      // но не публично (private) — предотвращает кэш на shared-прокси.
      'Cache-Control': 'private, max-age=86400',
    },
  })
}
