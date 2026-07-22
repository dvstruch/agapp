import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types'

// ВНИМАНИЕ: использует service_role key — обходит RLS.
// Использовать ТОЛЬКО в серверных route handlers, ТОЛЬКО после проверки роли админа
// либо для доверенных серверных операций (генерация signed URL с явной проверкой владения).
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
