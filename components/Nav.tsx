'use client'

// 導覽（自習有方向）：
//   平板／桌機（md 以上）＝左側導覽：字標＋圖示＋文字（作用中＝螢光綠圓角底），下方是帳號與安裝（安裝放最後）
//   手機＝頂部身分列＋底部導航（中間是導航拍檔造型的「開始自習」主鈕；「更多」打開全部頁面的入口）
// 作答中、後台不顯示（由 Shell 決定）

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import InstallApp from './InstallApp'
import UserChip from './UserChip'
import { isProgressPath } from './ProgressTabs'
import { replayTour } from './Tour'
import { Icon, type IconName, Tile, type TileColor, Wordmark } from './brand'
import { CLOUD } from '@/lib/auth-shared'

type L = { href: string; label: string; short: string; icon: IconName; color: TileColor }
export const PAGES: L[] = [
  { href: '/', label: '首頁', short: '首頁', icon: 'home', color: 'blue' },
  { href: '/study', label: 'K書讀書室', short: 'K書', icon: 'timer', color: 'sky' },
  { href: '/practice/new', label: '開始自習', short: '自習', icon: 'book', color: 'blue' },
  { href: '/progress', label: '學習進度', short: '進度', icon: 'trend', color: 'lime' },
  { href: '/wrong-book', label: '錯題本', short: '錯題', icon: 'wrong', color: 'pink' },
  { href: '/drill', label: '弱項特訓', short: '特訓', icon: 'bolt', color: 'violet' },
  { href: '/rank', label: '排行榜', short: '排行', icon: 'trophy', color: 'yellow' },
  ...(CLOUD ? [{ href: '/tests', label: '程度檢測', short: '檢測', icon: 'check', color: 'green' } as L, { href: '/workbook', label: '專屬教材', short: '教材', icon: 'doc', color: 'slate' } as L] : []),
  { href: '/parent', label: '家長日報', short: '家長', icon: 'family', color: 'green' },
]
const BOTTOM = ['/', '/wrong-book', '/progress']   // 手機底部的固定格（中間另有「開始自習」主鈕）

export default function Nav() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => { setOpen(false) }, [path])
  const active = (href: string) => (href === '/' ? path === '/' : href === '/progress' ? isProgressPath(path) : path.startsWith(href))
  const bottom = PAGES.filter(l => BOTTOM.includes(l.href))
  const moreActive = !bottom.some(l => active(l.href)) && !active('/practice/new')

  return (
    <>
      {/* ── 平板／桌機：左側導覽 ── */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[208px] flex-col border-r border-line bg-white md:flex">
        <Link href="/" aria-label="自習有方向首頁" className="px-5 pb-5 pt-6"><Wordmark size={21} /></Link>
        <nav aria-label="主選單" data-tour="nav" className="flex w-full flex-1 flex-col gap-1 overflow-y-auto px-3 pb-2">
          {PAGES.map(l => (
            <Link key={l.href} href={l.href} aria-current={active(l.href) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition ${active(l.href)
                ? 'bg-lime font-black text-ink'
                : 'font-medium text-ink-soft hover:bg-ink/[.04] hover:text-ink'}`}>
              <Icon name={l.icon} size={20} stroke={active(l.href) ? 2.4 : 2} />{l.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-line px-3 py-3">
          <UserChip compact />
          <InstallApp variant="rail" />
        </div>
      </aside>

      {/* ── 手機：身分列 ── */}
      <header className="no-print sticky top-0 z-30 flex items-center gap-2.5 border-b border-line bg-paper/95 px-4 py-2.5 backdrop-blur md:hidden">
        <Link href="/" aria-label="自習有方向首頁"><Wordmark size={18} sub={false} /></Link>
        <div className="ml-auto flex items-center gap-1">
          <UserChip />
          <InstallApp />
        </div>
      </header>

      {/* ── 手機：「更多」面板 ── */}
      {open && (
        <div className="no-print fixed inset-0 z-30 bg-ink/30 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-x-3 bottom-[96px] rounded-xl border-2 border-ink bg-white p-4 shadow-hard" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between text-sm font-bold">全部功能
              <button onClick={() => { setOpen(false); replayTour() }} className="flex items-center gap-1 text-xs font-medium text-brand-600"><Icon name="guide" size={14} />導覽</button>
            </div>
            <div className="grid grid-cols-4 gap-x-2 gap-y-4">
              {PAGES.map(l => (
                <Link key={l.href} href={l.href} className="flex flex-col items-center gap-1.5 text-xs">
                  <Tile color={l.color} icon={l.icon} size={46} />
                  <span className={active(l.href) ? 'font-black text-brand-600' : 'font-medium'}>{l.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── 手機：浮起的底部導航 ── */}
      <nav aria-label="主選單" data-tour="nav" className="no-print fixed inset-x-3 z-40 grid h-[66px] grid-cols-5 items-center rounded-2xl border-2 border-ink bg-white text-center text-[11px] shadow-hard md:hidden"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}>
        {bottom.slice(0, 2).map(l => <BottomLink key={l.href} l={l} on={active(l.href)} />)}
        <Link href="/practice/new" aria-label="開始自習" className="mx-auto -mt-9 flex flex-col items-center gap-0.5 font-black text-ink">
          <svg width="58" height="54" viewBox="0 0 58 54" aria-hidden>
            <path d="M13 8.5c0-5.4 5.8-8.7 10.5-6l27.7 16c4.7 2.7 4.7 9.4 0 12.1L23.5 46.6C18.8 49.3 13 46 13 40.6z" fill="#3155ff" stroke="#17201f" strokeWidth={3} strokeLinejoin="round" />
            <rect x="22" y="17" width="4.4" height="11" rx="2.2" fill="#fff" /><rect x="30.6" y="17" width="4.4" height="11" rx="2.2" fill="#fff" />
          </svg>
          自習
        </Link>
        {bottom.slice(2).map(l => <BottomLink key={l.href} l={l} on={active(l.href)} />)}
        <button onClick={() => setOpen(!open)} aria-expanded={open}
          className={`flex flex-col items-center gap-1 ${open || moreActive ? 'font-black text-brand-600' : 'text-ink-muted'}`}>
          <Icon name="more" size={22} />更多
        </button>
      </nav>
    </>
  )
}

function BottomLink({ l, on }: { l: L; on: boolean }) {
  return (
    <Link href={l.href} aria-current={on ? 'page' : undefined} className={`flex flex-col items-center gap-1 ${on ? 'font-black text-brand-600' : 'text-ink-muted'}`}>
      <Icon name={l.icon} size={22} stroke={on ? 2.6 : 2} />{l.short}
    </Link>
  )
}
