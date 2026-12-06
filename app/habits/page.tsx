'use client'

// 我的學習類型：學習習慣分析（lib/learning-profile.ts）套上人格外皮（lib/persona.ts），附改善建議與指標

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProgressTabs from '@/components/ProgressTabs'
import { Empty } from '@/components/ui'
import { type Indicator, type LearningProfile, MIN_TOTAL, REFS, REF_MS } from '@/lib/learning-profile'
import { collectProfile } from '@/lib/profile-data'
import { type PersonaResult, personaOf } from '@/lib/persona'
import { HeroDecor } from '@/components/brand'
import { type Profile, getProfile, saveProfile } from '@/lib/storage'

const LEVEL = {
  good: { label: '良好', icon: '●', cls: 'bg-green-50 text-green-800' },
  watch: { label: '留意', icon: '◐', cls: 'bg-amber-50 text-amber-800' },
  concern: { label: '可以加強', icon: '◆', cls: 'bg-orange-50 text-orange-800' },
  na: { label: '資料不足', icon: '○', cls: 'bg-black/5 text-ink-muted' },
}
const TONE = { good: 'border-green-600/30 bg-green-50/50', watch: 'border-amber-500/30 bg-amber-50/50', concern: 'border-orange-500/30 bg-orange-50/50' }
const QUADRANTS = [
  // 上排正確率高、下排正確率低；左快右慢
  { id: 'fluent', label: '快又準確', sub: '疾風者' }, { id: 'reflective', label: '慢而準確', sub: '深思者' },
  { id: 'impulsive', label: '快、還在探索', sub: '衝鋒者' }, { id: 'struggling', label: '慢、還在探索', sub: '築基者' },
] as const

export default function HabitsPage() {
  const [p, setP] = useState<LearningProfile | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  useEffect(() => { setP(collectProfile()); setProfile(getProfile()) }, [])
  if (!p || !profile) return null

  const calmPref = profile.calmMode ?? 'auto'
  const setCalm = (v: 'auto' | 'on' | 'off') => { const np = { ...profile, calmMode: v }; saveProfile(np); setProfile(np) }

  return (
    <div className="space-y-5">
      <ProgressTabs />
      <PersonaCard r={personaOf(p)} />

      {!p.enough && (
        <div className="leaf-sm bg-amber-50 px-4 py-3 text-sm text-amber-900">
          目前 {p.total} 題，滿 {MIN_TOTAL} 題後較準
          <Link href="/practice/new" className="ml-2 underline">去練習</Link>
        </div>
      )}

      {/* 模式 */}
      <section className="grid gap-3 md:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          {p.patterns.length === 0 ? <Empty>還看不出明顯的作答模式，多練一些再回來看</Empty> : p.patterns.map(x => (
            <div key={x.id} className={`card border p-4 ${TONE[x.tone]}`}>
              <div className="font-semibold">{x.tone === 'good' ? '✓' : x.tone === 'concern' ? '◆' : '◐'} {x.name}</div>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{x.desc}</p>
            </div>
          ))}
        </div>
        <TempoChart p={p} />
      </section>

      {/* 建議 */}
      {p.advice.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold">升級建議</h2>
          <ol className="mt-3 space-y-4">
            {p.advice.map((a, i) => (
              <li key={a.id} className="flex gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{i + 1}</span>
                <div className="min-w-0">
                  <div className="font-medium">{a.title}</div>
                  <div className="text-sm text-ink-soft">{a.why}</div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{a.how.map((h, j) => <li key={j}>{h}</li>)}</ul>
                  <div className="mt-1 text-xs text-ink-muted">研究依據：{REFS[a.ref].short}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 冷靜作答設定 */}
      <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="font-semibold">🧘 冷靜作答</div>
          <div className="text-sm text-ink-soft">
            送出答案前顯示檢查口訣、題目出現 5 秒後才能送出。
            {calmPref === 'auto' && (p.calmMode ? '（已自動開啟）' : '（未開啟）')}
          </div>
        </div>
        <div className="flex leaf-sm bg-black/5 p-0.5 text-sm">
          {(['auto', 'on', 'off'] as const).map(v => (
            <button key={v} onClick={() => setCalm(v)} className={`leaf-sm px-3 py-1 ${calmPref === v ? 'bg-white font-medium shadow-sm' : 'text-ink-soft'}`}>
              {{ auto: '自動', on: '開啟', off: '關閉' }[v]}
            </button>
          ))}
        </div>
      </section>

      {/* 指標 */}
      <section className="card p-5">
        <h2 className="font-semibold">各項指標</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {p.indicators.map(i => <IndicatorCard key={i.id} i={i} />)}
        </div>
      </section>

      <p className="text-xs text-ink-muted">參考作答時間：基礎 {REF_MS[1] / 1000} 秒、標準 {REF_MS[2] / 1000} 秒、進階 {REF_MS[3] / 1000} 秒</p>
    </div>
  )
}

function IndicatorCard({ i }: { i: Indicator }) {
  const l = LEVEL[i.level]
  return (
    <div className="leaf-sm border border-black/5 p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="font-medium">{i.title}</div>
        <span className={`chip shrink-0 ${l.cls}`}>{l.icon} {l.label}</span>
      </div>
      <div className="mt-1">{i.display}</div>
      <div className="mt-0.5 text-xs text-ink-muted">{i.evidence}</div>
      <details className="mt-1 text-xs">
        <summary className="cursor-pointer text-brand-600">研究依據</summary>
        <div className="mt-1 leading-relaxed text-ink-soft">{REFS[i.ref].full}</div>
      </details>
    </div>
  )
}

/** 作答節奏四象限（Kagan）：橫軸速度、縱軸正確率，標出學生目前的位置 */
function TempoChart({ p }: { p: LearningProfile }) {
  const t = p.tempo
  // 速度：參考時間倍數 0.25–2（對數）→ 0–100%；左快右慢
  const x = t.relSpeed == null ? null : Math.min(100, Math.max(0, ((Math.log2(t.relSpeed) + 2) / 3) * 100))
  const y = t.accuracy == null ? null : Math.min(100, Math.max(0, (1 - t.accuracy) * 100))
  return (
    <div className="card p-4">
      <div className="text-sm font-semibold">作答節奏</div>
      
      <div className="relative mt-3 aspect-square w-full">
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden leaf-sm">
          {QUADRANTS.map(qd => (
            <div key={qd.id} className={`flex flex-col items-center justify-center text-center ${t.quadrant === qd.id ? 'bg-brand-100' : 'bg-black/[.03]'}`}>
              <div className="text-xs font-medium">{qd.label}</div>
              <div className="text-[10px] text-ink-muted">{qd.sub}</div>
            </div>
          ))}
        </div>
        {x != null && y != null && (
          <div className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" title={`速度 ${t.relSpeed!.toFixed(2)} 倍參考時間、正確率 ${Math.round(t.accuracy! * 100)}%`}
            style={{ left: `${x}%`, top: `${y}%`, background: 'var(--viz-series-1)' }} />
        )}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-ink-muted"><span>← 快</span><span>慢 →</span></div>
      <div className="mt-1 text-xs text-ink-soft">
        {t.relSpeed == null ? '資料不足（需要 20 題以上）' : `作答時間約參考時間的 ${t.relSpeed.toFixed(2)} 倍、正確率 ${Math.round(t.accuracy! * 100)}%（上＝正確率高）`}
      </div>
    </div>
  )
}

/** 學習類型卡：像 MBTI 的類型名稱＋四字代碼＋天賦／升級祕訣 */
function PersonaCard({ r }: { r: PersonaResult }) {
  return (
    <section className="space-y-3">
      <div className={`t-${r.color} cut-lg relative overflow-hidden p-5 text-white`} style={{ background: 'var(--tile)' }}>
        <HeroDecor />
        <div className="relative flex items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center bg-white/25 font-head text-4xl font-black"
            style={{ clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)' }}>{r.emblem}</div>
          <div className="min-w-0">
            <div className="font-mono text-xs font-bold tracking-widest opacity-90">我的學習類型 · {r.en.toUpperCase()}</div>
            <div className="font-head text-3xl font-black">{r.name}</div>
            <div className="text-sm opacity-95">{r.tagline}</div>
          </div>
        </div>
        <div className="relative mt-4 flex gap-1.5">
          {r.axes.map(a => (
            <div key={a.label} className="flex-1 bg-white/20 px-2 py-1.5 text-center">
              <div className="font-head text-xl font-black leading-none">{a.pick}</div>
              <div className="mt-0.5 text-[10px] opacity-90">{a.label}</div>
            </div>
          ))}
        </div>
      </div>
      {(r.strengths.length > 0 || r.upgrade.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {r.strengths.length > 0 && (
            <div className="card p-4">
              <div className="text-sm font-semibold">天賦</div>
              <div className="mt-2 flex flex-wrap gap-1.5">{r.strengths.map(s => <span key={s} className="chip bg-brand-50 text-brand-700">{s}</span>)}</div>
              {r.secondary && <div className="mt-3 text-xs text-ink-muted">也有一點 <b className="text-ink">{r.secondary.name}</b> 的特質</div>}
            </div>
          )}
          <div className="card p-4">
            <div className="text-sm font-semibold">升級祕訣</div>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">{r.upgrade.map(u => <li key={u}>{u}</li>)}</ul>
          </div>
        </div>
      )}
    </section>
  )
}
