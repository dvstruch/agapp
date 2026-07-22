'use client'
import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'

type Theme = 'light' | 'dark' | 'system'

interface ThemeState {
  theme: Theme
  setTheme: (t: Theme, userId?: string | null) => Promise<void>
  hydrate: (userId?: string | null) => Promise<void>
  applyToDom: () => void
}

const LOCAL_KEY = 'amigeek_theme'

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'system',

  applyToDom: () => {
    const { theme } = get()
    const root = document.documentElement
    const resolved =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        : theme
    root.classList.toggle('dark', resolved === 'dark')
  },

  hydrate: async (userId) => {
    // Неавторизован — берём из localStorage. Авторизован — синхронизируем с profiles.theme.
    let theme: Theme = 'system'
    if (userId) {
      const supabase = createClient()
      const { data } = await supabase.from('profiles').select('theme').eq('id', userId).single()
      if (data?.theme) theme = data.theme as Theme
    } else if (typeof window !== 'undefined') {
      theme = (localStorage.getItem(LOCAL_KEY) as Theme) || 'system'
    }
    set({ theme })
    get().applyToDom()
  },

  setTheme: async (theme, userId) => {
    set({ theme })
    get().applyToDom()
    if (typeof window !== 'undefined') localStorage.setItem(LOCAL_KEY, theme)
    if (userId) {
      const supabase = createClient()
      await supabase.from('profiles').update({ theme }).eq('id', userId)
    }
  },
}))
