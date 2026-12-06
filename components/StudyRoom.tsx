'use client'

// K書讀書室小動畫：12 個座位，有人在讀就亮燈、坐人（顏色＝科目），休息中的人桌上一杯熱飲；
// 人越多房間越亮、越滿。資料來自 lib/presence-client.ts（裝置帳號模式只有自己）

import type { Person } from '@/lib/presence-client'

const SEATS = 12
// 座位順序：前排中間（自己）→ 往外、往後填
const ORDER = [5, 6, 9, 10, 4, 7, 1, 2, 8, 11, 0, 3]
const ROWS = [
  { y: 74, s: 0.72, x0: 78, x1: 282 },
  { y: 112, s: 0.86, x0: 58, x1: 302 },
  { y: 156, s: 1, x0: 36, x1: 324 },
]
const SUBJECT_COLOR: Record<string, string> = { 數學: '#3b4fff', 英語: '#f0326a', 英文: '#f0326a', 國文: '#ff6a3d', 理化: '#12b482', 自然: '#12b482', 生物: '#12b482', 地球科學: '#12b482', 社會: '#7b5cff', 歷史: '#7b5cff', 地理: '#7b5cff', 公民: '#7b5cff' }
const colorOf = (s: string) => SUBJECT_COLOR[s] ?? '#56648a'

export default function StudyRoom({ people, online }: { people: Person[]; online: boolean }) {
  const me = people.find(p => p.me)
  const others = people.filter(p => !p.me)
  const seated: (Person | null)[] = Array(SEATS).fill(null)
  const queue = [...(me ? [me] : []), ...others]
  queue.slice(0, SEATS).forEach((p, i) => { seated[ORDER[i]] = p })
  const extra = Math.max(0, queue.length - SEATS)
  const n = people.length
  const fill = Math.min(1, n / SEATS)
  const studying = people.filter(p => p.kind === 'focus').length

  return (
    <section className="card overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <div>
          <div className="font-semibold">讀書室</div>
          <div className="text-xs text-ink-muted">{online ? `${studying} 人專注中${n - studying > 0 ? ` · ${n - studying} 人休息` : ''}` : n ? '只有你' : '還沒有人'}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="font-head text-3xl font-black tabular-nums leading-none">{n}</div>
          <div className="w-16">
            <div className="text-[10px] text-ink-muted">{fill >= 1 ? '客滿' : fill >= 0.5 ? '熱鬧' : fill > 0 ? '有人' : '空'}</div>
            <div className="h-1.5 bg-ink/10"><div className="h-full" style={{ width: `${Math.max(fill, 0.04) * 100}%`, background: 'var(--brand-grad)', transition: 'width .6s' }} /></div>
          </div>
        </div>
      </div>

      <svg viewBox="0 0 360 196" className="mt-2 block w-full" role="img" aria-label={`讀書室現在 ${n} 人`}>
        <defs>
          <linearGradient id="sr-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2440" /><stop offset="1" stopColor="#2c3655" /></linearGradient>
          <linearGradient id="sr-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a4566" /><stop offset="1" stopColor="#56648a" /></linearGradient>
          <radialGradient id="sr-lamp"><stop offset="0" stopColor="#fff3b0" stopOpacity=".85" /><stop offset="1" stopColor="#fff3b0" stopOpacity="0" /></radialGradient>
          <linearGradient id="sr-brand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d4ff3a" /><stop offset=".5" stopColor="#5fe3a1" /><stop offset="1" stopColor="#38bdf8" /></linearGradient>
        </defs>
        {/* 牆、窗、地板 */}
        <rect width="360" height="196" fill="url(#sr-wall)" />
        <polygon points="0,58 360,58 360,196 0,196" fill="url(#sr-floor)" />
        {[60, 160, 260].map(x => (
          <g key={x}>
            <rect x={x} y={10} width={40} height={30} fill="#0e1428" stroke="#56648a" strokeWidth={1.5} />
            <line x1={x + 20} y1={10} x2={x + 20} y2={40} stroke="#56648a" strokeWidth={1} />
            <circle cx={x + 30} cy={18} r={1} fill="#fff" className="sr-twinkle" style={{ animationDelay: `${x / 100}s` }} />
          </g>
        ))}
        <rect x={0} y={54} width={360} height={4} fill="url(#sr-brand)" opacity={0.35 + fill * 0.65} />
        {/* 房間整體亮度隨人數變化 */}
        <rect width="360" height="196" fill="#ffd970" opacity={fill * 0.12} style={{ transition: 'opacity .8s' }} />

        {ROWS.map((row, ri) => Array.from({ length: 4 }, (_, ci) => {
          const idx = ri * 4 + ci
          const x = row.x0 + ((row.x1 - row.x0) / 3) * ci
          return <Seat key={idx} x={x} y={row.y} s={row.s} p={seated[idx]} delay={idx * 0.37} />
        }))}

        {extra > 0 && (
          <g>
            <rect x={312} y={8} width={42} height={18} fill="url(#sr-brand)" />
            <text x={333} y={21} fontSize={11} fontWeight={800} textAnchor="middle" fill="#121a2e">+{extra}</text>
          </g>
        )}
      </svg>

      {people.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 py-3">
          {people.slice(0, 16).map((p, i) => (
            <span key={i} className={`chip ${p.me ? 'bg-brand-50 font-bold text-brand-700' : 'bg-ink/5 text-ink-soft'}`}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: p.kind === 'break' ? '#ffa41f' : colorOf(p.subject) }} />
              {p.me ? '我' : p.name} · {p.kind === 'break' ? '休息' : p.subject}{p.topic && p.kind === 'focus' ? ` ${p.topic}` : ''}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

function Seat({ x, y, s, p, delay }: { x: number; y: number; s: number; p: Person | null; delay: number }) {
  const c = p ? colorOf(p.subject) : '#56648a'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* 檯燈光 */}
      {p && <ellipse cx={0} cy={2} rx={34} ry={16} fill="url(#sr-lamp)" className="sr-glow" style={{ animationDelay: `${delay}s` }} />}
      {/* 人（坐在桌子後面） */}
      {p && (
        <g className={p.kind === 'focus' ? 'sr-bob' : 'sr-sway'} style={{ animationDelay: `${delay}s` }}>
          <path d="M-11,0 L-8,-15 L8,-15 L11,0 Z" fill={c} />
          <circle cx={0} cy={-21} r={7} fill="#ffd9b8" />
          <path d="M-7,-23 Q0,-32 7,-23 L7,-25 Q0,-31 -7,-25 Z" fill="#2c2233" />
          {p.me && <polygon points="0,-36 -4,-42 4,-42" fill="url(#sr-brand)" className="sr-me" />}
        </g>
      )}
      {/* 桌子 */}
      <polygon points="-22,0 22,0 25,8 -25,8" fill={p ? '#c9a87a' : '#6b6f80'} />
      <rect x={-25} y={8} width={50} height={3} fill={p ? '#9a7a52' : '#4d5163'} />
      <rect x={-21} y={11} width={3} height={10} fill="#3a3f55" /><rect x={18} y={11} width={3} height={10} fill="#3a3f55" />
      {/* 檯燈 */}
      <line x1={17} y1={0} x2={17} y2={-12} stroke="#2c3655" strokeWidth={1.4} />
      <polygon points="13,-12 21,-12 19,-16 15,-16" fill={p ? '#ffe27d' : '#8a8fa0'} />
      {p?.kind === 'focus' && (
        <g>
          {/* 打開的書，翻頁 */}
          <polygon points="-12,2 0,0 0,6 -12,7" fill="#fff" />
          <polygon points="0,0 12,2 12,7 0,6" fill="#f1f3f8" />
          <polygon points="0,0 9,1.5 9,6.5 0,6" fill="#fff" className="sr-page" style={{ animationDelay: `${delay * 2}s` }} />
        </g>
      )}
      {p?.kind === 'break' && (
        <g>
          <rect x={-5} y={-3} width={8} height={8} fill="#fff" />
          <path d="M3,-1 h2 v4 h-2" fill="none" stroke="#fff" strokeWidth={1} />
          <path d="M-2,-6 q2,-3 0,-6 M1,-6 q2,-3 0,-6" fill="none" stroke="#fff" strokeWidth={0.8} className="sr-steam" />
        </g>
      )}
    </g>
  )
}
