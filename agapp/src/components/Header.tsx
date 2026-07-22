'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'

const LINKS = [
  { href: '/', label: 'Главная' },
  { href: '/catalog', label: 'Каталог' },
  { href: '/my-books', label: 'Мои раскраски' },
  { href: '/favorites', label: 'Избранное' },
  { href: '/recent', label: 'Недавнее' },
  { href: '/achievements', label: 'Достижения' },
  { href: '/feedback', label: 'Обратная связь' },
]

export function Header() {
  const pathname = usePathname()
  if (pathname.startsWith('/admin')) return null

  return (
    <header className="hidden border-b border-neutral-200 bg-white/80 backdrop-blur md:block dark:border-neutral-800 dark:bg-neutral-950/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          AMIGEEK<span className="text-brand-500">.colors</span>
        </Link>
        <nav className="flex items-center gap-6">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={clsx(
                'text-sm transition-colors hover:text-brand-600',
                pathname === l.href ? 'font-medium text-brand-600' : 'text-neutral-600 dark:text-neutral-300'
              )}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/profile"
            className="rounded-xl bg-neutral-100 px-3 py-1.5 text-sm font-medium hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700"
          >
            Профиль
          </Link>
        </nav>
      </div>
    </header>
  )
}
