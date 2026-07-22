import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const MAX_BYTES = 3 * 1024 * 1024
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const AVATAR_BUCKET = 'avatars' // публичный bucket — аватары не являются защищаемым контентом

export async function POST(request: Request) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'no_file' }, { status: 400 })

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'invalid_type' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'too_large' }, { status: 400 })
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer())

  let processed: Buffer
  try {
    processed = await sharp(inputBuffer)
      .rotate() // учитывает EXIF-ориентацию с телефонов
      .resize(256, 256, { fit: 'cover' })
      .webp({ quality: 85 })
      .toBuffer()
  } catch (err) {
    console.error('Sharp processing failed:', err)
    return NextResponse.json({ error: 'image_processing_failed' }, { status: 500 })
  }

  const admin = createAdminClient()
  const path = `${user.id}/avatar-${Date.now()}.webp`

  const { error: uploadError } = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(path, processed, { contentType: 'image/webp', upsert: true })
  if (uploadError) return NextResponse.json({ error: 'upload_failed' }, { status: 500 })

  const { data: publicUrl } = admin.storage.from(AVATAR_BUCKET).getPublicUrl(path)
  await supabase.from('profiles').update({ avatar_url: publicUrl.publicUrl }).eq('id', user.id)

  return NextResponse.json({ url: publicUrl.publicUrl })
}
