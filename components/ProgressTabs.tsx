'use client'

// 學習進度：題型進度、段考、今日、歷程、學習類型合在一起，用上方分頁切換

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export const PROGRESS_TABS = [
  { href: '/progress', label: '題型進度' },
  { href: '/exam', label: '段考' },
  { href: '/today', label: '今日' },
  { href: '/progress/history', label: '歷程' },
  { href: '/habits', label: '學習類型' },
]
export const isProgressPath = (p: string) => PROGRESS_TABS.some(t => p === t.href || p.startsWith(`${t.href}/`))

export default function ProgressTabs() {
  const path = usePathname()
  const on = (href: string) => (href === '/progress' ? path === '/progress' : path.startsWith(href))
  return (
    <nav aria-label="學習進度" className="no-print -mx-4 mb-4 overflow-x-auto border-b border-line px-4">
      <div className="flex min-w-max gap-1">
        {PROGRESS_TABS.map(t => (
          <Link key={t.href} href={t.href} aria-current={on(t.href) ? 'page' : undefined}
            className={`relative px-3 py-2.5 text-sm ${on(t.href) ? 'font-bold text-ink' : 'text-ink-muted hover:text-ink'}`}>
            {t.label}
            {on(t.href) && <span className="absolute inset-x-2 bottom-0 h-[3px]" style={{ background: 'var(--brand-grad)' }} />}
          </Link>
        ))}
      </div>
    </nav>
  )
}
