// Ручные доменные типы (упрощённая проекция схемы БД).
// В production рекомендуется генерировать через `supabase gen types typescript`,
// это даст 100%-ное соответствие миграциям — см. README.

export type Status = 'draft' | 'published' | 'hidden'
export type HueGroup =
  | 'yellow' | 'orange' | 'red' | 'pink' | 'violet'
  | 'blue' | 'green' | 'brown' | 'gray' | 'black' | 'other'
export type PageProgressStatus = 'not_started' | 'in_progress' | 'completed'

export interface Profile {
  id: string
  nickname: string
  avatar_url: string | null
  role: 'user' | 'admin'
  theme: 'light' | 'dark' | 'system'
}

export interface ColoringBook {
  id: string
  slug: string
  title: string
  description: string | null
  cover_url: string | null
  status: Status
  is_new: boolean
  sort_order: number
}

export interface PurchaseLink {
  id: string
  book_id: string
  label: string
  url: string
  sort_order: number
}

export interface Page {
  id: string
  book_id: string
  page_number: number
  title: string | null
  thumbnail_path: string | null
  preview_path: string | null
  full_path: string | null
  status: Status
  sort_order: number
}

export interface OfficialColor {
  id: string
  page_id: string
  color_number: number
  code: string
  hex: string
  hue_group: HueGroup
  sort_order: number
}

export interface MarkerBrand { id: string; name: string; sort_order: number }
export interface Marker {
  id: string
  brand_id: string
  code: string
  name: string | null
  hex: string
  hue_group: HueGroup
  sort_order: number
}

export interface UserPalette {
  id: string
  user_id: string
  page_id: string
  name: string
  is_public: boolean
  created_at: string
  // денормализовано на клиенте после join'а:
  author_nickname?: string
  likes_count?: number
  liked_by_me?: boolean
}

export interface UserPaletteColor {
  id: string
  palette_id: string
  official_color_id: string
  marker_id: string
}

export interface AchievementDefinition {
  id: string
  code: string
  title: string
  description: string | null
  icon: string | null
  condition_type: string
  threshold: number
  is_hidden: boolean
  sort_order: number
}

export interface UserAchievement {
  user_id: string
  achievement_id: string
  progress: number
  unlocked_at: string | null
}

export interface NewsItem {
  id: string
  title: string
  cover_url: string | null
  content_md: string
  status: Status
  published_at: string | null
}

export interface AppSettings {
  app_name: string
  feedback_telegram_url: string
  watermark_text: string
  seo_meta_title: string
  logo_url: string | null
}

// Placeholder-тип для Database generic в supabase-js (намеренно `any` — совместим с любой
// формой схемы до генерации реальных типов). Заменить на сгенерированный `Database`
// из `supabase gen types typescript` в продакшене.
export type Database = any
