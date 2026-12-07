'use client'

// 排行榜：近 7 天練習題數／專注時間／連續天數（lib/leaderboard.ts）。
// 雲端模式從 /api/leaderboard 拿全館（名字遮罩）；裝置帳號模式只有自己。

import { useEffect, useState } from 'react'
import { Icon } from '@/components/brand'
import { CLOUD } from '@/lib/auth-shared'
import { type Board, BOARDS, type RankRow, buildRanking } from '@/lib/leaderboard'
import { getActivity, getProfile, getStudyDays, today } from '@/lib/storage'
import { authFetch } from '@/lib/supabase'

const MEDAL = ['t-lime', 't-blue', 't-orange']

export default function RankPage() {
  const [board, setBoard] = useState<Board>('answered')
  const [rows, setRows] = useState<RankRow[] | null>(null)
  const [me, setMe] = useState<RankRow | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    setRows(null); setErr('')
    const local = () => {
      const r = buildRanking([{ id: 'me', name: getProfile().name || '我', activity: getActivity(), days: getStudyDays() }], 'me', today(), board)
      setRows(r); setMe(r[0] ?? null)
    }
    if (!CLOUD) { local(); return }
    authFetch(`/api/leaderboard?board=${board}`)
      .then(async r => { if (!r.ok) throw new Error((await r.json()).error); return r.json() })
      .then((j: { top: RankRow[]; me: RankRow | null }) => { setRows(j.top); setMe(j.me) })
      .catch(e => { setErr(String(e.message ?? e)); local() })
  }, [board])

  const unit = BOARDS.find(b => b.id === board)!.unit
  const top3 = (rows ?? []).slice(0, 3)
  const rest = (rows ?? []).slice(3)
  const meOutside = me && !(rows ?? []).some(r => r.me)

  return (
    <div className="space-y-4">
      <div className="relative -mx-4 -mt-4 px-4 pb-4 pt-5 sm:-mt-6 sm:pt-7">
        <div className="hero-band h-[150px]" />
        <div className="relative">
          <div className="font-mono text-[11px] font-bold tracking-wider text-ink/70">LAST 7 DAYS</div>
          <h1 className="flex items-center gap-2 text-2xl font-black"><Icon name="trophy" size={24} />排行榜</h1>
          <div className="mt-3 flex gap-1.5">
            {BOARDS.map(b => (
              <button key={b.id} onClick={() => setBoard(b.id)} aria-pressed={board === b.id}
                className={`rounded-lg border-2 px-3 py-1.5 text-sm ${board === b.id ? 'border-ink bg-brand-500 font-bold text-white shadow-hard-sm' : 'border-line bg-white text-ink'}`}>{b.label}</button>
            ))}
          </div>
        </div>
      </div>

      {err && <div className="text-xs text-ink-muted">{err}</div>}
      {!rows ? <div className="text-sm text-ink-muted">載入中…</div> : rows.length === 0 ? <div className="card p-6 text-center text-sm text-ink-muted">這週還沒有紀錄</div> : (
        <>
          {/* 前三名：頒獎台 */}
          <div className="grid grid-cols-3 items-end gap-2">
            {[1, 0, 2].map(k => {
              const r = top3[k]
              if (!r) return <div key={k} />
              const h = [132, 108, 92][k]
              return (
                <div key={r.id} className="flex flex-col items-center">
                  <div className={`mb-1 max-w-full truncate text-sm ${r.me ? 'font-black text-brand-700' : 'font-bold'}`}>{r.me ? `${r.name}（我）` : r.name}</div>
                  <div className={`${MEDAL[k]} relative flex w-full flex-col items-center justify-start rounded-t-xl border-2 border-b-0 border-ink pt-2`} style={{ background: 'var(--tile)', height: h }}>
                    <div className="font-head text-3xl font-black leading-none">{r.rank}</div>
                    <div className="mt-1 font-head text-lg font-bold tabular-nums">{r[board]}<span className="text-xs"> {unit}</span></div>
                  </div>
                </div>
              )
            })}
          </div>

          {(rest.length > 0 || meOutside) && (
            <div className="card divide-y divide-line">
              {rest.map(r => <Row key={r.id} r={r} board={board} unit={unit} />)}
              {meOutside && me && <Row r={me} board={board} unit={unit} />}
            </div>
          )}
          {!CLOUD && <div className="text-center text-xs text-ink-muted">裝置帳號只有你自己</div>}
        </>
      )}
    </div>
  )
}

function Row({ r, board, unit }: { r: RankRow; board: Board; unit: string }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 ${r.me ? 'bg-brand-50' : ''}`}>
      <span className="w-8 font-head text-lg font-bold tabular-nums text-ink-muted">{r.rank}</span>
      <span className={`min-w-0 flex-1 truncate ${r.me ? 'font-bold' : ''}`}>{r.me ? `${r.name}（我）` : r.name}</span>
      <span className="font-head font-bold tabular-nums">{r[board]}<span className="text-xs font-normal text-ink-muted"> {unit}</span></span>
    </div>
  )
}
