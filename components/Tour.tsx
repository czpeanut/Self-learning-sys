'use client'

// 初次進站導覽：依序框出首頁的重點（目標用 data-tour 標記），挖空遮罩＋說明框（上一步／下一步／略過）。
// 每個帳號看過一次就不再自動播放（localStorage），首頁底部與「更多」面板可以重看。

import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { currentUser } from '@/lib/accounts'
import { Mascot } from './brand'

type Step = { target: string; title: string; body: string }
const STEPS: Step[] = [
  { target: 'start', title: 'NEXT STEP', body: '今天先做這件，按「開始練習」就出發' },
  { target: 'goal', title: '今日目標', body: '每天練幾題，圈滿就達標' },
  { target: 'entries', title: '功能入口', body: '錯題本、弱項特訓、K書讀書室、排行榜都在這' },
  { target: 'progress', title: '學習進度', body: '段考準備度、各題型熟練度、你的學習類型' },
  { target: 'tasks', title: '今日任務', body: '照順序做，最上面最重要' },
  { target: 'nav', title: '選單', body: '隨時切換頁面；中間的方塊直接開始自習' },
]
const EVT = 'sls-tour'
const seenKey = () => `sls-tour-seen:${currentUser()?.id ?? 'local'}`

export function replayTour() {
  if (typeof window === 'undefined') return
  if (window.location.pathname !== '/') { try { localStorage.removeItem(seenKey()) } catch { /* 無痕模式 */ } window.location.href = '/'; return }
  window.dispatchEvent(new Event(EVT))
}

/** 找第一個看得到的目標（手機與桌機的選單各有一個 data-tour="nav"） */
function findTarget(name: string): HTMLElement | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`))
  return els.find(e => e.getBoundingClientRect().width > 0) ?? null
}

export default function Tour() {
  const [i, setI] = useState<number | null>(null)
  const [box, setBox] = useState<DOMRect | null>(null)

  useEffect(() => {
    let seen = true
    try { seen = !!localStorage.getItem(seenKey()) } catch { /* 讀不到就不自動播放 */ }
    const t = seen ? undefined : setTimeout(() => setI(0), 600)
    const on = () => setI(0)
    window.addEventListener(EVT, on)
    return () => { if (t) clearTimeout(t); window.removeEventListener(EVT, on) }
  }, [])

  const steps = STEPS
  const close = useCallback(() => {
    setI(null)
    try { localStorage.setItem(seenKey(), '1') } catch { /* 無痕模式 */ }
  }, [])

  // 量目標位置；捲到看得到
  useLayoutEffect(() => {
    if (i == null) return
    const el = findTarget(steps[i].target)
    if (!el) { setBox(null); return }
    const r0 = el.getBoundingClientRect()
    if (getComputedStyle(el).position !== 'fixed' && (r0.top < 70 || r0.bottom > window.innerHeight - 90)) el.scrollIntoView({ block: 'center' })
    const measure = () => setBox(el.getBoundingClientRect())
    measure()
    const t = setTimeout(measure, 250)
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true)
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true) }
  }, [i, steps])

  useEffect(() => {
    if (i == null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') setI(x => (x != null && x < steps.length - 1 ? x + 1 : x))
      if (e.key === 'ArrowLeft') setI(x => (x ? x - 1 : x))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [i, close, steps.length])

  if (i == null) return null
  const s = steps[i]
  const last = i === steps.length - 1
  const pad = 6
  const vw = typeof window !== 'undefined' ? window.innerWidth : 400
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  // 說明框：目標下方放得下就放下方，否則放上方；沒有目標就置中
  const W = Math.min(300, vw - 32)
  let tip: React.CSSProperties = { left: (vw - W) / 2, top: vh / 2 - 80 }
  if (box) {
    const left = Math.min(Math.max(16, box.left + box.width / 2 - W / 2), vw - W - 16)
    tip = box.bottom + 170 < vh ? { left, top: box.bottom + pad + 10 } : { left, top: Math.max(16, box.top - pad - 10 - 150) }
    if (box.left > W + 40 && box.height > vh * 0.5) tip = { left: box.right + 14, top: Math.min(box.top + 20, vh - 180) }
    if (box.width < 120 && box.height > vh * 0.5) tip = { left: box.right + 14, top: vh / 2 - 80 }
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`導覽：${s.title}`}>
      {/* 挖空遮罩：用大陰影把目標以外變暗 */}
      {box ? (
        <div className="pointer-events-none fixed transition-all duration-300"
          style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2, boxShadow: '0 0 0 9999px rgba(18,26,46,0.62)', outline: '3px solid #d5f544', borderRadius: 14 }} />
      ) : <div className="fixed inset-0 bg-ink/60" />}
      <div className="fixed inset-0" onClick={close} />
      <div className="card-strong fixed p-4 transition-all duration-300" style={{ ...tip, width: W }}>
        <Mascot pose={i === 0 ? 'wave' : last ? 'run' : 'point'} size={58} className="absolute -top-12 right-3" />
        <div className="flex items-center justify-between">
          <div className="font-mono text-[11px] font-bold text-ink-muted">{i + 1} / {steps.length}</div>
          <button onClick={close} className="text-xs text-ink-muted hover:text-ink">略過</button>
        </div>
        <div className="mt-1 text-base font-black">{s.title}</div>
        <p className="mt-0.5 text-sm text-ink-soft">{s.body}</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-1">{steps.map((_, k) => <span key={k} className={`h-1.5 rounded-full ${k === i ? 'w-5 bg-brand-500' : 'w-1.5 bg-ink/15'}`} />)}</div>
          <div className="flex gap-2">
            {i > 0 && <button onClick={() => setI(i - 1)} className="btn-outline px-3 py-1 text-sm">上一步</button>}
            <button onClick={() => (last ? close() : setI(i + 1))} className="btn-primary px-3 py-1 text-sm">{last ? '開始使用' : '下一步'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
