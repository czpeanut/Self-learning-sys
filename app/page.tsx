'use client'

// 學生主控台（自習有方向）：
//   頁首「今天，從這裡開始」＋導航圖形＋導航拍檔 → NEXT STEP 卡（今日任務第一件：先練什麼、為什麼、約幾分鐘）
//   左欄：今日目標刻度環、8 個功能入口、學習進度卡（段考準備度＋本週題數／熟練知識點／學習類型＋學習路徑）
//   右欄：待做的程度檢測、專屬教材、其餘今日任務；安裝 App 放在最後
//   第一次進站播放導覽（components/Tour.tsx，目標用 data-tour 標記）

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import InstallApp from '@/components/InstallApp'
import PendingTests from '@/components/PendingTests'
import Tour, { replayTour } from '@/components/Tour'
import WorkbookCard from '@/components/WorkbookCard'
import { fmtDate } from '@/components/ui'
import { Entry, Gauge, HexBadge, Icon, type IconName, Mascot, NavNode, Stripes, Tile, type TileColor } from '@/components/brand'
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
  const tasks = buildTasks(d, exam, weakAll, startReview)
  const next = tasks[0]

  return (
    <div className="relative">
      {/* ── 頁首：今天，從這裡開始 ●—◎ ＋導航拍檔 ── */}
      <div className="relative flex items-end gap-3 pb-4 pt-1 sm:pt-3">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-ink-soft">{hello}，{d.name || '同學'} <span className="ml-1 font-head text-xs font-bold text-ink-muted">{isoWeek()}</span></div>
          <h1 className="mt-1 flex flex-wrap items-center gap-x-3 text-[30px] font-black leading-tight sm:text-[40px]">今天，從這裡開始<NavNode size={64} className="hidden sm:block" /></h1>
          <p className="mt-1 text-sm text-ink-soft">按照自己的節奏，一步一步前進。</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
            <span className="flex items-center gap-1.5 rounded-lg border-2 border-ink bg-white px-2.5 py-1 font-bold"><span className="text-tangerine"><Icon name="flame" size={15} /></span>連續 <b className="font-head text-brand-500">{d.streak}</b> 天</span>
            {!d.studyDay
              ? <Link href="/study" className="flex items-center gap-1.5 rounded-lg border-2 border-ink bg-lime px-2.5 py-1 font-bold">今天還沒簽到 →</Link>
              : <span className="flex items-center gap-1.5 rounded-lg border-2 border-ink bg-white px-2.5 py-1 font-bold">{d.studyDay.checkOutAt ? `已簽退 ${hm(d.studyDay.checkInAt)}–${hm(d.studyDay.checkOutAt)}` : `在館中 · ${hm(d.studyDay.checkInAt)}${d.studyDay.seat ? ` · ${d.studyDay.seat}` : ''}`}</span>}
          </div>
        </div>
        <div className="relative hidden shrink-0 sm:block">
          <span className="absolute -left-16 top-2 rotate-[-8deg] text-sm font-black text-ink">一起出發吧！<span className="ml-0.5 text-tangerine">〃</span></span>
          <Mascot pose="run" size={120} />
        </div>
        <Mascot pose="run" size={76} className="-mb-1 sm:hidden" />
      </div>

      {/* ── NEXT STEP：今天第一件該做的事 ── */}
      <NextStep t={next} active={d.active} />

      <div className="relative mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr] lg:grid-rows-[auto_auto_1fr]">
          {/* ── 今日目標：放射刻度環＋數字 ── */}
          <div data-tour="goal" className="card relative flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden p-4 sm:p-5 lg:col-start-1">
            <Gauge value={d.today.answered} total={d.goal} size={92}>
              <div className="font-head text-2xl font-black leading-none tabular-nums">{d.today.answered}</div>
              <div className="text-[10px] text-ink-muted">/ {d.goal} 題</div>
            </Gauge>
            <div className="relative min-w-0 flex-1 space-y-2">
              <div className="text-[16px] font-black">{d.today.answered >= d.goal ? '今日目標達成 🎉' : `今日目標還差 ${d.goal - d.today.answered} 題`}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                <span>正確率 <b className="font-head text-base text-brand-500">{acc == null ? '—' : `${acc}%`}</b></span>
                <span>作答 <b className="font-head text-base text-ink">{d.today.minutes}</b> 分鐘</span>
                <span>待複習 <b className="font-head text-base text-ink">{d.due}</b> 題</span>
              </div>
              <div className="sr-only">今日進度 {goalPct}%</div>
            </div>
          </div>

          {/* ── 功能入口 ── */}
          <div className="min-w-0 space-y-4 lg:col-start-1">
            <div data-tour="entries" className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-8">
              {ENTRIES.map(e => <Entry key={e.href} {...e} />)}
            </div>
            {ai && !ai.ai && (
              <div className="rounded-lg border border-tangerine/40 bg-tangerine-soft px-4 py-2 text-sm text-ink">未連接 AI：可練題庫題型與「免AI」知識點</div>
            )}
          </div>

          {/* ── 學習進度：段考＋題型＋學習類型＋學習路徑 ── */}
          <ProgressCard exam={exam} d={d} />

          {/* ── 右欄：程度檢測、專屬教材、其餘今日任務 ── */}
          <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <PendingTests />
            <WorkbookCard />
            <Tasks tasks={tasks.slice(1)} />
          </div>
      </div>

      {/* 安裝 App 放在最後 */}
      <div className="relative mt-6 space-y-2">
        <InstallApp variant="card" />
        <div className="flex items-center justify-between">
          <button onClick={replayTour} className="flex items-center gap-1 text-xs text-ink-muted hover:text-ink"><Icon name="guide" size={14} />重看導覽</button>
          <Stripes h={12} />
        </div>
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

/** 學習進度：段考倒數＋準備度、三格數字（本週題數／熟練知識點／學習類型）、學習路徑（已掌握 → 練習中 → 下一步）；整張點進 /progress */
function ProgressCard({ exam, d }: { exam: ExamSummary | null; d: HomeData }) {
  const pct = exam ? Math.round(exam.r.readiness * 100) : 0
  const good = d.mastery.filter(m => m.score >= 80).length
  const recent = [...d.mastery].sort((a, b) => b.lastPracticedAt - a.lastPracticedAt)
  const path = [
    { label: '已掌握', name: recent.find(m => m.score >= 80)?.kp ?? '—', state: 'done' as const },
    { label: '練習中', name: (d.active?.scope[0]?.kp) ?? recent.find(m => m.score < 80)?.kp ?? '—', state: 'now' as const },
    { label: '下一步', name: exam?.r.gaps[0]?.name ?? [...d.mastery].sort((a, b) => a.score - b.score).find(m => m.score < 60)?.kp ?? '選範圍開始', state: 'next' as const },
  ]
  return (
    <Link href="/progress" data-tour="progress" className="card block min-w-0 self-start overflow-hidden transition hover:border-ink/40 lg:col-start-1">
      <div className="flex items-baseline justify-between px-4 pt-4">
        <h2 className="text-[18px] font-black"><span className="mr-1.5 font-head text-[15px] tracking-wide">PROGRESS</span>學習進度</h2>
        <span className="text-xs font-bold text-brand-500">查看全部 →</span>
      </div>
      <div className="flex items-center gap-3.5 px-4 pt-3">
        <HexBadge value={exam ? exam.r.daysLeft : '?'} sub="DAYS" size={54} />
        <div className="min-w-0 flex-1 space-y-1.5">
          {exam ? <>
            <div className="flex items-baseline justify-between gap-2 text-[15px] font-black"><span className="truncate">{exam.label}</span><span className="font-head text-brand-500">{pct}%</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-ink/[.08]"><div className="sweep h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} /></div>
            <div className="truncate text-xs text-ink-muted">{exam.r.gaps.length ? `先補：${exam.r.gaps.slice(0, 2).map(g => g.name).join('、')}` : '範圍內題型都熟練了'}</div>
          </> : <>
            <div className="text-[15px] font-black">設定段考範圍</div>
            <div className="text-xs text-ink-muted">看還缺哪些題型</div>
          </>}
        </div>
      </div>
      <div className="mx-4 mt-4 grid grid-cols-3 divide-x divide-line rounded-lg border border-line">
        <Stat label="本週題數" value={d.week} />
        <Stat label="熟練知識點" value={good} sub={d.mastery.length ? `/${d.mastery.length}` : undefined} />
        <div className="flex items-center gap-2 px-3 py-3">
          <span className={`t-${d.persona.color} flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink text-sm font-black`} style={{ background: 'var(--tile)' }}>{d.persona.emblem}</span>
          <span className="min-w-0"><span className="block truncate text-sm font-black">{d.persona.name}</span><span className="block text-[11px] text-ink-muted">學習類型</span></span>
        </div>
      </div>
      {/* 學習路徑 */}
      <div className="relative grid grid-cols-3 px-4 pb-4 pt-5">
        <div aria-hidden className="absolute left-[16.7%] right-[50%] top-[34px] h-[3px] bg-brand-500" />
        <div aria-hidden className="absolute left-[50%] right-[16.7%] top-[34px] border-t-[3px] border-dotted border-ink/30" />
        {path.map(p => (
          <div key={p.label} className="relative flex flex-col items-center text-center">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full border-[3px] ${p.state === 'done' ? 'border-ink bg-brand-500 text-white' : p.state === 'now' ? 'border-ink bg-lime text-ink' : 'border-dashed border-ink/40 bg-white text-ink/40'}`}>
              {p.state === 'next' ? <span className="text-xs font-black">?</span> : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>}
            </span>
            <span className="mt-1.5 text-[13px] font-black">{p.label}</span>
            <span className="line-clamp-2 max-w-[9rem] text-[11px] text-ink-muted">{p.name}</span>
          </div>
        ))}
      </div>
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

type Task = { key: string; color: TileColor; icon: IconName; title: string; desc: string; href?: string; onClick?: () => void; cta: string; next: { title: string; why: string; min: number } }

function buildTasks(d: HomeData, exam: ExamSummary | null, weak: KPMastery[], onReview: () => void): Task[] {
  const tasks: Task[] = []
  if (d.active) {
    const left = Math.max(1, d.active.settings.questionsPerRound - (d.active.rounds[d.active.rounds.length - 1]?.answers.length ?? 0))
    tasks.push({ key: 'resume', color: 'blue', icon: 'book', title: `繼續${sessionLabel(d.active)}`, desc: `${d.active.scope.length} 個${d.active.exam || d.active.mode === 'drill' ? '題型' : '知識點'} · ${fmtDate(d.active.createdAt)} 開始`, href: `/practice/session?id=${d.active.id}`, cta: '繼續', next: { title: `接著練：${d.active.scope[0]?.kp ?? sessionLabel(d.active)}`, why: '上次練到一半，接著完成這一波。', min: Math.max(5, Math.round(left * 1.2)) } })
  }
  if (!d.studyDay) {
    tasks.push({ key: 'checkin', color: 'sky', icon: 'cal', title: '到館簽到', desc: '訂好今天的計畫', href: '/study', cta: '簽到', next: { title: '先簽到：訂今天的計畫', why: '想好今天要讀什麼，再開始。', min: 2 } })
  }
  if (d.due > 0) {
    tasks.push({ key: 'review', color: 'pink', icon: 'wrong', title: `複習到期錯題 ${d.due} 題`, desc: '隔天重做最不容易忘', onClick: onReview, cta: '去複習', next: { title: `先複習：到期錯題 ${d.due} 題`, why: '錯過的題目隔幾天再做一次，最不容易忘。', min: Math.max(3, Math.round(d.due * 1.5)) } })
  }
  if (exam) {
    const g = exam.r.gaps[0]
    tasks.push({ key: 'exam', color: 'orange', icon: 'target', title: `段考衝刺：今天 ${exam.r.todayDone}/${exam.r.perDay} 題`, desc: `距離${exam.label} ${exam.r.daysLeft} 天`, href: '/exam', cta: '衝刺', next: { title: `先練：${g?.name ?? exam.label}`, why: g ? `${exam.label}範圍裡最該先補的題型。` : `距離${exam.label}還有 ${exam.r.daysLeft} 天。`, min: Math.max(5, Math.round(exam.r.perDay * 1.2)) } })
  }
  if (weak.length) {
    tasks.push({ key: 'drill', color: 'violet', icon: 'bolt', title: `特訓：${weak.slice(0, 2).map(w => w.kp).join('、')}`, desc: '連續答對 3 題達標', href: `/drill?${weak.map(w => `t=${encodeURIComponent(kpKey(w))}`).join('&')}`, cta: '開始', next: { title: `先練：${weak[0].kp}`, why: '上次卡在這裡，這組先練它。', min: 10 } })
  }
  if (d.today.answered < d.goal) {
    tasks.push({ key: 'goal', color: 'green', icon: 'flame', title: `今天還差 ${d.goal - d.today.answered} 題達標`, desc: '選範圍開始練', href: '/practice/new', cta: '自習', next: { title: `今天還差 ${d.goal - d.today.answered} 題`, why: '選一個範圍，系統依你的程度出題。', min: Math.max(5, Math.round((d.goal - d.today.answered) * 1.2)) } })
  }
  return tasks
}

/** NEXT STEP 卡：墨黑描邊＋硬陰影；右側方格紙裝飾 */
function NextStep({ t, active }: { t: Task | undefined; active: Session | null }) {
  const n = t?.next ?? { title: '自己選範圍練習', why: '今天的任務都完成了，想多練就自己挑。', min: 10 }
  const primary = <><span>{t ? (active && t.key === 'resume' ? '繼續練習' : '開始練習') : '開始練習'}</span><span aria-hidden>→</span></>
  return (
    <section data-tour="start" className="card-strong relative overflow-hidden p-4 sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -right-4 -top-6 hidden h-[150%] w-[46%] rotate-[-4deg] border-l border-brand-100 sm:block"
        style={{ backgroundImage: 'linear-gradient(#dce9ff 1px, transparent 1px), linear-gradient(90deg, #dce9ff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <span className="next-tag-sm">Next step ›</span>
          <h2 className="mt-2 text-[24px] font-black leading-tight sm:text-[30px]">{n.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{n.why}</p>
          <p className="mt-2 flex items-center gap-1 text-sm font-bold"><Icon name="timer" size={16} />約 {Math.min(30, n.min)} 分鐘</p>
        </div>
        <div className="flex w-full gap-2.5 sm:w-auto">
          {t?.href ? <Link href={t.href} className="btn-primary flex-1 px-5 py-3 text-base sm:flex-none">{primary}</Link>
            : t?.onClick ? <button onClick={t.onClick} className="btn-primary flex-1 px-5 py-3 text-base sm:flex-none">{primary}</button>
            : <Link href="/practice/new" className="btn-primary flex-1 px-5 py-3 text-base sm:flex-none">{primary}</Link>}
          <Link href="/practice/new" className="btn-outline flex-1 px-4 py-3 sm:flex-none">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
            調整安排
          </Link>
        </div>
      </div>
    </section>
  )
}

function Tasks({ tasks }: { tasks: Task[] }) {
  return (
    <section data-tour="tasks">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-[18px] font-black">今日任務</h2>
        <span className="text-xs text-ink-muted">{tasks.length ? `還有 ${tasks.length} 件` : '都完成了 🎉'}</span>
      </div>
      <div className="stagger space-y-2.5">
        {tasks.map(t => {
          const body = (
            <>
              <Tile color={t.color} icon={t.icon} size={42} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{t.title}</span>
                <span className="block truncate text-xs text-ink-muted">{t.desc}</span>
              </span>
              <span className="shrink-0 rounded-lg border-2 border-ink bg-white px-3 py-1 text-xs font-black">{t.cta}</span>
            </>
          )
          const cls = 'card flex w-full items-center gap-3 p-2.5 pr-3 text-left transition hover:border-ink/40'
          return t.href
            ? <Link key={t.key} href={t.href} className={cls}>{body}</Link>
            : <button key={t.key} onClick={t.onClick} className={cls}>{body}</button>
        })}
        {tasks.length === 0 && <div className="card flex items-center gap-3 p-3 text-sm text-ink-muted"><Mascot pose="tablet" size={48} />沒有其他任務了</div>}
      </div>
    </section>
  )
}
