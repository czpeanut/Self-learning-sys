'use client'

// 學生主控台（霓虹方塊版）：
//   主色區塊（問候、連續天數、到館狀態）→ 今日目標刻度環 → 8 個功能入口 → 學習進度（段考準備度＋題型熟練＋學習類型，點進 /progress）
//   右欄（手機排在後面）：待做的程度檢測、專屬教材、今日任務（第一項加漸層外框）；安裝 App 放在最後
//   第一次進站播放導覽（components/Tour.tsx，目標用 data-tour 標記）

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import InstallApp from '@/components/InstallApp'
import PendingTests from '@/components/PendingTests'
import Tour, { replayTour } from '@/components/Tour'
import WorkbookCard from '@/components/WorkbookCard'
import { fmtDate } from '@/components/ui'
import { Entry, Gauge, HeroDecor, HexBadge, Icon, type IconName, Tile, type TileColor } from '@/components/brand'
import { CLOUD } from '@/lib/auth-shared'
import { createReviewSession } from '@/lib/session-client'
import { getActivity, dueReviews, getMasteryMap, getProfile, getStudyDay, listSessions, streakDays, todayLog } from '@/lib/storage'
import { personaOf, type PersonaResult } from '@/lib/persona'
import { collectProfile } from '@/lib/profile-data'
import { windowDates } from '@/lib/leaderboard'
import type { KPMastery, Session, StudyDay } from '@/lib/types'
import { kpKey, sessionLabel } from '@/lib/types'
import { useAIStatus } from '@/lib/use-ai-status'
import { type ExamSummary, useExamReadiness } from '@/lib/use-exam-readiness'

type HomeData = {
  name: string; goal: number; streak: number
  today: ReturnType<typeof todayLog>
  due: number
  active: Session | null
  studyDay: StudyDay | null
  mastery: KPMastery[]
  week: number
  persona: PersonaResult
}

/** ISO 週次（情境列：2026 W43） */
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return `${t.getUTCFullYear()} W${Math.ceil(((t.getTime() - y.getTime()) / 86400000 + 1) / 7)}`
}
const hm = (t: number) => { const x = new Date(t); return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}` }

export default function Home() {
  const router = useRouter()
  const ai = useAIStatus()
  const exam = useExamReadiness()
  const [d, setD] = useState<HomeData | null>(null)

  useEffect(() => {
    const sessions = listSessions()
    const p = getProfile()
    setD({
      name: p.name, goal: p.dailyGoal, streak: streakDays(), today: todayLog(), due: dueReviews().length,
      active: sessions.find(s => s.status === 'active') ?? null,
      studyDay: getStudyDay(),
      mastery: Object.values(getMasteryMap()).filter(m => m.attempts > 0),
      week: (() => { const w = new Set(windowDates(todayLog().date)); return getActivity().filter(l => w.has(l.date)).reduce((t, l) => t + l.answered, 0) })(),
      persona: personaOf(collectProfile()),
    })
  }, [])

  if (!d) return null
  const weakAll = d.mastery.filter(m => m.score < 60).sort((a, b) => a.score - b.score).slice(0, 6)
  const startReview = () => { const s = createReviewSession(); if (s) router.push(`/practice/session?id=${s.id}`) }

  const goalPct = Math.min(100, Math.round((d.today.answered / Math.max(1, d.goal)) * 100))
  const acc = d.today.answered ? Math.round((d.today.correct / d.today.answered) * 100) : null
  const hour = new Date().getHours()
  const hello = hour < 11 ? '早安' : hour < 18 ? '午安' : '晚安'

  return (
    <div className="relative">
      {/* ── 主色區塊：問候＋連續天數／到館狀態 ── */}
      <div className="relative -mx-4 -mt-4 px-4 pb-5 pt-5 sm:-mt-6 sm:pt-7">
        <div className="hero-band h-[210px] md:h-[190px]"><HeroDecor /></div>
        <div className="relative flex flex-wrap items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center bg-ink text-xl font-black text-[#d4f53c] cut-sm">{(d.name || '同').slice(0, 1)}</span>
          <div className="min-w-0">
            <div className="font-mono text-[11px] font-bold tracking-wider text-ink/70">{isoWeek()}</div>
            <h1 className="text-[22px] font-black leading-tight sm:text-[26px]">{hello}，{d.name || '同學'}</h1>
          </div>
          <div className="flex w-full flex-wrap gap-2 text-[13px] sm:ml-auto sm:w-auto">
            <span className="flex items-center gap-1.5 bg-ink/85 px-3 py-1.5 text-white leaf-sm"><span className="text-[#ffb547]"><Icon name="flame" size={15} /></span>連續 <b className="font-head text-[#d4f53c]">{d.streak}</b> 天</span>
            {!d.studyDay
              ? <Link href="/study" className="flex items-center gap-1.5 bg-white/80 px-3 py-1.5 font-medium leaf-sm">今天還沒簽到 →</Link>
              : <span className="flex items-center gap-1.5 bg-ink/85 px-3 py-1.5 text-white leaf-sm">{d.studyDay.checkOutAt ? `已簽退 ${hm(d.studyDay.checkInAt)}–${hm(d.studyDay.checkOutAt)}` : `在館中 · ${hm(d.studyDay.checkInAt)}${d.studyDay.seat ? ` · ${d.studyDay.seat}` : ''}`}</span>}
          </div>
        </div>
      </div>

      {/* 手機：目標 → 入口 → 段考與任務 → 知識點；桌機：左欄目標／入口／知識點，右欄段考與任務 */}
      <div className="relative grid gap-5 lg:grid-cols-[1.4fr_1fr] lg:grid-rows-[auto_auto_1fr]">
          {/* ── 今日目標：放射刻度環＋數字 ── */}
          <div data-tour="goal" className="card relative flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden p-4 shadow-lift sm:p-5 lg:col-start-1">
            <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rotate-45" style={{ background: 'linear-gradient(135deg, rgba(95,227,161,0.22), transparent)' }} />
            <Gauge value={d.today.answered} total={d.goal} size={92}>
              <div className="font-head text-2xl font-bold leading-none tabular-nums">{d.today.answered}</div>
              <div className="text-[10px] text-ink-muted">/ {d.goal} 題</div>
            </Gauge>
            <div className="relative min-w-0 flex-1 space-y-2">
              <div className="text-[15px] font-bold">{d.today.answered >= d.goal ? '今日目標達成 🎉' : `今日目標還差 ${d.goal - d.today.answered} 題`}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                <span>正確率 <b className="grad-text font-head text-base">{acc == null ? '—' : `${acc}%`}</b></span>
                <span>作答 <b className="font-head text-base text-ink">{d.today.minutes}</b> 分鐘</span>
                <span>待複習 <b className="font-head text-base text-ink">{d.due}</b> 題</span>
              </div>
              <div className="sr-only">今日進度 {goalPct}%</div>
            </div>
            <Link data-tour="start" href={d.active ? `/practice/session?id=${d.active.id}` : '/practice/new'} className="btn-primary relative w-full sm:w-auto">
              {d.active ? '繼續練習 →' : '開始自習 →'}
            </Link>
          </div>

          {/* ── 功能入口 ── */}
          <div className="min-w-0 space-y-4 lg:col-start-1">
            <div data-tour="entries" className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-8">
              {ENTRIES.map(e => <Entry key={e.href} {...e} />)}
            </div>
            {ai && !ai.ai && (
              <div className="leaf border border-amber-500/30 bg-amber-50 px-4 py-2 text-sm text-amber-900">未連接 AI：可練題庫題型與「免AI」知識點</div>
            )}
          </div>

          {/* ── 學習進度：段考＋題型＋學習類型合成一張 ── */}
          <ProgressCard exam={exam} d={d} />

          {/* ── 右欄：程度檢測、專屬教材、今日任務 ── */}
          <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <PendingTests />
            <WorkbookCard />
            <Tasks d={d} exam={exam} weak={weakAll} onReview={startReview} />
          </div>

      </div>

      {/* 安裝 App 放在最後 */}
      <div className="relative mt-5 space-y-2">
        <InstallApp variant="card" />
        <button onClick={replayTour} className="flex items-center gap-1 text-xs text-ink-muted hover:text-ink"><Icon name="guide" size={14} />重看導覽</button>
      </div>
      <Tour />
    </div>
  )
}

const ENTRIES: { href: string; color: TileColor; icon: IconName; label: string }[] = [
  { href: '/practice/new', color: 'blue', icon: 'book', label: '開始自習' },
  { href: '/progress', color: 'lime', icon: 'trend', label: '學習進度' },
  { href: '/wrong-book', color: 'pink', icon: 'wrong', label: '錯題本' },
  { href: '/drill', color: 'violet', icon: 'bolt', label: '弱項特訓' },
  { href: '/study', color: 'sky', icon: 'timer', label: 'K書讀書室' },
  { href: '/rank', color: 'yellow', icon: 'trophy', label: '排行榜' },
  { href: '/habits', color: 'orange', icon: 'persona', label: '學習類型' },
  CLOUD ? { href: '/tests', color: 'green', icon: 'check', label: '程度檢測' } : { href: '/parent', color: 'green', icon: 'family', label: '家長日報' },
]

/** 學習進度：上半段考倒數（橘粉漸層＋六角徽章），下半三格：本週題數、熟練知識點、學習類型；整張點進 /progress */
function ProgressCard({ exam, d }: { exam: ExamSummary | null; d: HomeData }) {
  const pct = exam ? Math.round(exam.r.readiness * 100) : 0
  const good = d.mastery.filter(m => m.score >= 80).length
  return (
    <Link href="/progress" data-tour="progress" className="card block min-w-0 self-start overflow-hidden transition hover:shadow-lift lg:col-start-1">
      <div className="relative flex items-center gap-4 overflow-hidden px-4 py-3.5 text-white" style={{ background: 'var(--exam-grad)' }}>
        <div aria-hidden className="absolute inset-y-0 -right-2 w-32" style={{ background: 'repeating-linear-gradient(120deg, rgba(255,255,255,0.14) 0 8px, transparent 8px 18px)' }} />
        <HexBadge value={exam ? exam.r.daysLeft : '?'} sub="DAYS" />
        <div className="relative min-w-0 flex-1 space-y-1.5">
          {exam ? <>
            <div className="text-[15px] font-bold">{exam.label} · 準備度 <span className="font-head">{pct}%</span></div>
            <div className="h-2 bg-white/30"><div className="sweep h-2" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #fff3a6, #ffe066)' }} /></div>
            <div className="truncate text-xs opacity-95">{exam.r.gaps.length ? `先補：${exam.r.gaps.slice(0, 2).map(g => g.name).join('、')}` : '範圍內題型都熟練了'}</div>
          </> : <>
            <div className="text-[15px] font-bold">設定段考範圍</div>
            <div className="text-xs opacity-95">看還缺哪些題型</div>
          </>}
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-line">
        <Stat label="本週題數" value={d.week} />
        <Stat label="熟練知識點" value={good} sub={d.mastery.length ? `/${d.mastery.length}` : undefined} />
        <div className="flex items-center gap-2 px-3 py-3">
          <span className={`t-${d.persona.color} flex h-8 w-8 shrink-0 items-center justify-center font-head text-sm font-black text-white`} style={{ background: 'var(--tile)', clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)' }}>{d.persona.emblem}</span>
          <span className="min-w-0"><span className="block truncate text-sm font-bold">{d.persona.name}</span><span className="block text-[11px] text-ink-muted">學習類型</span></span>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-sm font-medium text-brand-600">看學習進度<span>→</span></div>
    </Link>
  )
}

function Stat({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="px-3 py-3">
      <div className="font-head text-xl font-bold leading-none tabular-nums">{value}<span className="text-xs font-normal text-ink-muted">{sub}</span></div>
      <div className="mt-1 text-[11px] text-ink-muted">{label}</div>
    </div>
  )
}

type Task = { key: string; color: TileColor; icon: IconName; title: string; desc: string; href?: string; onClick?: () => void; cta: string }

function Tasks({ d, exam, weak, onReview }: { d: HomeData; exam: ExamSummary | null; weak: KPMastery[]; onReview: () => void }) {
  const tasks: Task[] = []
  if (d.active) {
    tasks.push({ key: 'resume', color: 'blue', icon: 'book', title: `繼續${sessionLabel(d.active)}`, desc: `${d.active.scope.length} 個${d.active.exam || d.active.mode === 'drill' ? '題型' : '知識點'} · ${fmtDate(d.active.createdAt)} 開始`, href: `/practice/session?id=${d.active.id}`, cta: '繼續' })
  }
  if (!d.studyDay) {
    tasks.push({ key: 'checkin', color: 'sky', icon: 'cal', title: '到館簽到', desc: '訂好今天的計畫', href: '/study', cta: '簽到' })
  }
  if (d.due > 0) {
    tasks.push({ key: 'review', color: 'pink', icon: 'wrong', title: `複習到期錯題 ${d.due} 題`, desc: '隔天重做最不容易忘', onClick: onReview, cta: '去複習' })
  }
  if (exam) {
    tasks.push({ key: 'exam', color: 'orange', icon: 'target', title: `段考衝刺：今天 ${exam.r.todayDone}/${exam.r.perDay} 題`, desc: `距離${exam.label} ${exam.r.daysLeft} 天`, href: '/exam', cta: '衝刺' })
  }
  if (weak.length) {
    tasks.push({ key: 'drill', color: 'violet', icon: 'bolt', title: `特訓：${weak.slice(0, 2).map(w => w.kp).join('、')}`, desc: '連續答對 3 題達標', href: `/drill?${weak.map(w => `t=${encodeURIComponent(kpKey(w))}`).join('&')}`, cta: '開始' })
  }
  if (d.today.answered < d.goal) {
    tasks.push({ key: 'goal', color: 'green', icon: 'flame', title: `今天還差 ${d.goal - d.today.answered} 題達標`, desc: '選範圍開始練', href: '/practice/new', cta: '自習' })
  }

  return (
    <section data-tour="tasks">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-[18px] font-black">今日任務</h2>
        <span className="text-xs text-ink-muted">{tasks.length ? `${tasks.length} 件` : '都完成了 🎉'}</span>
      </div>
      <div className="stagger space-y-2.5">
        {tasks.map((t, i) => {
          const dark = t.color === 'yellow' || t.color === 'lime'
          const body = (
            <>
              <Tile color={t.color} icon={t.icon} size={42} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{t.title}</span>
                <span className="block truncate text-xs text-ink-muted">{t.desc}</span>
              </span>
              <span className={`t-${t.color} leaf-sm shrink-0 px-3 py-1.5 text-xs font-bold ${dark ? 'text-ink' : 'text-white'}`} style={{ background: 'var(--tile)' }}>{t.cta}</span>
            </>
          )
          const cls = `card flex w-full items-center gap-3 p-2.5 pr-3 text-left transition hover:shadow-lift ${i === 0 ? 'frame' : ''}`
          return t.href
            ? <Link key={t.key} href={t.href} className={cls}>{body}</Link>
            : <button key={t.key} onClick={t.onClick} className={cls}>{body}</button>
        })}
      </div>
    </section>
  )
}
