import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const COVERS_BUCKET = 'covers' // публичный bucket — обложки не защищаемый контент, нужны для SEO/шаринга

export async function POST(request: Request) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = user ? await supabase.from('profiles').select('role').eq('id', user.id).single() : { data: null }
  if (!user || profile?.role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const bookId = formData.get('book_id') as string | null
  if (!file || !bookId) return NextResponse.json({ error: 'missing_fields' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  let processed: Buffer
  try {
    processed = await sharp(buffer).rotate().resize(800, null, { withoutEnlargement: true }).webp({ quality: 85 }).toBuffer()
  } catch (err) {
    console.error('Sharp processing failed:', err)
    return NextResponse.json({ error: 'image_processing_failed' }, { status: 500 })
  }

  const admin = createAdminClient()
  const path = `${bookId}/cover-${Date.now()}.webp`
  const { error: uploadError } = await admin.storage.from(COVERS_BUCKET).upload(path, processed, { contentType: 'image/webp', upsert: true })
  if (uploadError) return NextResponse.json({ error: 'upload_failed' }, { status: 500 })

  const { data: publicUrl } = admin.storage.from(COVERS_BUCKET).getPublicUrl(path)
  await admin.from('coloring_books').update({ cover_url: publicUrl.publicUrl }).eq('id', bookId)

  return NextResponse.json({ url: publicUrl.publicUrl })
}
