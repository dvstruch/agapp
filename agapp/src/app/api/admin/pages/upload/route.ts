import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'pages'

/**
 * Генерирует 3 версии изображения (см. ТЗ, раздел 13):
 *  - thumbnail: ~320px, quality 70 — для сеток
 *  - preview:   ~1200px, quality 82 — обычный просмотр
 *  - full:      ~2400px, quality 90 — активный зум
 * Если оригинал меньше целевой ширины — не увеличиваем искусственно (withoutEnlargement).
 * Всё сохраняется в приватный bucket, отдаётся только через /api/images/[pageId] (см. этот роут).
 */
async function makeVariant(buffer: Buffer, width: number, quality: number) {
  return sharp(buffer).rotate().resize(width, null, { withoutEnlargement: true }).webp({ quality }).toBuffer()
}

export async function POST(request: Request) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = user ? await supabase.from('profiles').select('role').eq('id', user.id).single() : { data: null }
  if (!user || profile?.role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const pageId = formData.get('page_id') as string | null
  if (!file || !pageId) return NextResponse.json({ error: 'missing_fields' }, { status: 400 })

  const inputBuffer = Buffer.from(await file.arrayBuffer())

  let thumbnail: Buffer, preview: Buffer, full: Buffer
  try {
    ;[thumbnail, preview, full] = await Promise.all([
      makeVariant(inputBuffer, 320, 70),
      makeVariant(inputBuffer, 1200, 82),
      makeVariant(inputBuffer, 2400, 90),
    ])
  } catch (err) {
    console.error('Sharp processing failed:', err)
    return NextResponse.json({ error: 'image_processing_failed: возможно, файл повреждён или не является изображением' }, { status: 500 })
  }

  const admin = createAdminClient()
  const base = `${pageId}/${Date.now()}`
  const paths = {
    thumbnail_path: `${base}-thumb.webp`,
    preview_path: `${base}-preview.webp`,
    full_path: `${base}-full.webp`,
  }

  const uploads = await Promise.all([
    admin.storage.from(BUCKET).upload(paths.thumbnail_path, thumbnail, { contentType: 'image/webp', upsert: true }),
    admin.storage.from(BUCKET).upload(paths.preview_path, preview, { contentType: 'image/webp', upsert: true }),
    admin.storage.from(BUCKET).upload(paths.full_path, full, { contentType: 'image/webp', upsert: true }),
  ])
    if (uploads.some((u) => u.error)) {
        console.error(
            'Storage upload errors:',
            uploads.map((u) => u.error)
        )

        return NextResponse.json(
            {
                error: uploads.map((u) => u.error?.message || 'unknown')
            },
            { status: 500 }
        )
    }

  const { error: dbError } = await admin.from('pages').update(paths).eq('id', pageId)
  if (dbError) return NextResponse.json({ error: 'db_update_failed' }, { status: 500 })

  return NextResponse.json({ ok: true, ...paths })
}
