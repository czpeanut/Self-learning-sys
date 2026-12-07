// 「讀向」視覺的共用元件：標誌、字標、導航圖形、導航拍檔（吉祥物）、斜紋、圖示、功能入口、刻度環、徽章

import Link from 'next/link'

export const BRAND = '讀向'

/** 標誌：導航拍檔的頭（藍色圓角三角＋兩隻眼睛），放在螢光綠圓角方塊上 */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-lime" style={{ width: size, height: size }}>
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 40 40">
        <path d="M9 5.5c0-3 3.2-4.8 5.8-3.3l20 11.6c2.6 1.5 2.6 5.3 0 6.8l-20 11.6C12.2 33.7 9 31.8 9 28.8z" fill="#3155ff" stroke="#17201f" strokeWidth={2.4} strokeLinejoin="round" />
        <rect x="15" y="12" width="3" height="7.5" rx="1.5" fill="#fff" /><rect x="21" y="12" width="3" height="7.5" rx="1.5" fill="#fff" />
      </svg>
    </span>
  )
}

/** 導航圖形 ●—◎：從現在的位置，連結下一步的學習目標 */
export function NavNode({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size * 0.5} viewBox="0 0 60 30" aria-hidden className={`shrink-0 ${className}`}>
      <circle cx="7" cy="22" r="5" fill="#3155ff" />
      <path d="M12 22 C 22 22, 26 14, 36 14" fill="none" stroke="#17201f" strokeWidth={3} strokeLinecap="round" />
      <circle cx="46" cy="14" r="10" fill="#fff" stroke="#17201f" strokeWidth={3.4} />
      <circle cx="46" cy="14" r="4.6" fill="#3155ff" />
    </svg>
  )
}

/** 字標：「讀」墨黑＋「向」電光藍＋導航圖形，下面一行 AI STUDY NAVIGATOR */
export function Wordmark({ size = 22, sub = true }: { size?: number; sub?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex flex-col">
        <span className="font-black leading-none tracking-tight" style={{ fontSize: size }}>讀<span className="text-brand-500">向</span></span>
        {sub && <span className="mt-1 font-head font-bold uppercase leading-none tracking-[0.08em] text-ink-soft" style={{ fontSize: Math.max(7, size * 0.3) }}>AI Study Navigator</span>}
      </span>
      <NavNode size={size * 1.5} />
    </span>
  )
}

/** 藍橙綠三條斜紋（運動節奏） */
export function Stripes({ h = 18, className = '' }: { h?: number; className?: string }) {
  return <span aria-hidden className={`stripes ${className}`} style={{ height: h }}><i /><i /><i /></span>
}

export type MascotPose = 'run' | 'point' | 'look' | 'tablet' | 'wave'

// 身體（viewBox 120×124）：左邊 x=30、上緣 (46,9)→(96,38)、下緣 (96,56)→(46,85)。
// 手腳畫在身體「後面」、起點在身體裡面，看起來就是從身體長出來的；只有要碰到臉前面的動作（看遠方、拿平板）才畫在前面，起點剛好落在身體邊緣
const BODY = 'M30 18c0-8 8.6-12.8 15.6-8.8l50 29c7 4 7 14 0 18l-50 29C38.6 89.2 30 84.4 30 76.4z'
const HIP_A = [50, 74] as const, HIP_B = [64, 67] as const, SH_L = [40, 56] as const, SH_R = [78, 50] as const

/** 導航拍檔：藍色圓角三角＋白色眼睛＋墨黑手腳；定位（look）／指路（point）／回饋（tablet）／出發（run）／打招呼（wave）。animate＝跑步動畫（只對 run） */
export function Mascot({ pose = 'wave', size = 120, className = '', animate = false }: { pose?: MascotPose; size?: number; className?: string; animate?: boolean }) {
  const limb = { fill: 'none', stroke: '#17201f', strokeWidth: 6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const run = pose === 'run'
  const anim = run && animate
  const g = (cls: string, o: readonly [number, number], d: string) =>
    <g className={anim ? cls : undefined} style={anim ? { transformOrigin: `${o[0]}px ${o[1]}px` } : undefined}><path d={d} {...limb} /></g>
  // 後面那層（身體擋住起點）
  const legs = run
    ? <>{g('mc-leg-a', HIP_A, 'M50 74 L38 98 L26 100')}{g('mc-leg-b', HIP_B, 'M64 67 L80 92 L82 108')}</>
    : <><path d="M50 74 L48 110 L38 112" {...limb} /><path d="M64 67 L68 110 L78 112" {...limb} /></>
  const back: Record<MascotPose, React.ReactNode> = {
    run: <>{g('mc-arm-a', SH_L, 'M40 56 L18 66 L12 56')}{g('mc-arm-b', SH_R, 'M78 50 L100 60 L108 50')}</>,
    point: <><path d="M40 58 L22 74" {...limb} /><path d="M78 46 L104 30" {...limb} /><path d="M104 30 l9 -4" {...limb} strokeWidth={4.5} /></>,
    look: <path d="M78 52 L98 68" {...limb} />,
    tablet: null,
    wave: <><path d="M40 58 L20 72" {...limb} /><path d="M78 46 L98 30 L100 15" {...limb} /></>,
  }
  const front: Partial<Record<MascotPose, React.ReactNode>> = {
    look: <path d="M30.5 50 L22 34 L50 27" {...limb} />,
    tablet: <><path d="M30.5 64 L56 76" {...limb} /><path d="M86 60 L94 72" {...limb} /></>,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 120 124" aria-hidden className={`shrink-0 overflow-visible ${className}`}>
      <ellipse cx="57" cy="116" rx="34" ry="5" fill="#d5f544" className={anim ? 'mc-shadow' : undefined} style={anim ? { transformOrigin: '57px 116px' } : undefined} />
      <g className={anim ? 'mc-bob' : undefined}>
        {legs}
        {back[pose]}
        <path d={BODY} fill="#3155ff" />
        <rect x="47" y="38" width="6" height="15" rx="3" fill="#fff" /><rect x="59" y="38" width="6" height="15" rx="3" fill="#fff" />
        {pose === 'tablet' && <rect x="56" y="58" width="36" height="26" rx="4" fill="#6b7372" stroke="#17201f" strokeWidth={4} transform="rotate(-12 74 71)" />}
        {front[pose]}
      </g>
      {pose === 'look' && <path d="M104 18c-6 0-10 4.4-10 9.6 0 7 10 16.4 10 16.4s10-9.4 10-16.4c0-5.2-4-9.6-10-9.6z" fill="#d5f544" stroke="#17201f" strokeWidth={2.5} />}
      {run && <g className={anim ? 'mc-speed' : undefined}><path d="M4 40 h12 M0 52 h14 M6 64 h9" stroke="#ff7a3d" strokeWidth={4} strokeLinecap="round" /></g>}
      {pose === 'point' && <path d="M108 52 l9 -2 M106 60 l8 3" stroke="#ff7a3d" strokeWidth={4} strokeLinecap="round" />}
      {pose === 'tablet' && <path d="M16 28 l-6 -5 M22 20 l-3 -8 M100 24 l5 -7 M108 32 l8 -3" stroke="#ff7a3d" strokeWidth={4} strokeLinecap="round" />}
    </svg>
  )
}

/** 載入動畫：導航拍檔在跑道上跑步（地上斜紋往後退），下面一行字。delay＝晚一點才出現，快速載入就不會閃一下 */
export function RunnerLoader({ label = '載入中', size = 84, className = '', delay = true }: { label?: string; size?: number; className?: string; delay?: boolean }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center py-6 ${delay ? 'runner-in' : ''} ${className}`}>
      <div className="relative" style={{ width: size * 2.2 }}>
        <div className="mx-auto" style={{ width: size }}><Mascot pose="run" size={size} animate /></div>
        <div className="runner-track mt-[-6px] h-2.5 w-full overflow-hidden rounded-full" />
      </div>
      <div className="mt-3 text-sm font-bold text-ink">{label}<span className="runner-dots" /></div>
    </div>
  )
}

const PATHS = {
  home: <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  book: <><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z" /><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  wrong: <><path d="M5 3h11l3 3v15H5z" /><path d="M9.5 10.5l5 5M14.5 10.5l-5 5" /></>,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  check: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3v2h6V3M9 12l2 2 4-4" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></>,
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  trend: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
  family: <><circle cx="8" cy="7" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2 21a6 6 0 0 1 12 0M14 21a4 4 0 0 1 8 0" /></>,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  card: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  'user+': <><circle cx="10" cy="8" r="4" /><path d="M3 21a7 7 0 0 1 14 0M19 8v6M16 11h6" /></>,
  doc: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h7M9 16h7" /></>,
  msg: <path d="M4 4h16v12H9l-5 4z" />,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
  flame: <path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5.5 1-8.5z" />,
  more: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  play: <path d="M8 5v14l11-7z" fill="currentColor" />,
  trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8M9 18h6" /></>,
  persona: <><path d="M12 2l8.5 5v10L12 22l-8.5-5V7z" /><circle cx="12" cy="10" r="2.6" /><path d="M7.5 17a4.5 4.5 0 0 1 9 0" /></>,
  guide: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
} as const
export type IconName = keyof typeof PATHS

export function Icon({ name, size = 22, stroke = 2 }: { name: IconName; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">{PATHS[name]}</svg>
  )
}

export type TileColor = 'blue' | 'orange' | 'pink' | 'violet' | 'green' | 'yellow' | 'sky' | 'slate' | 'lime'

/** 圖示方塊（平塗色塊＋墨黑描邊） */
export function Tile({ color, icon, size = 52, iconSize }: { color: TileColor; icon: IconName; size?: number; iconSize?: number }) {
  return <span className={`tile t-${color}`} style={{ width: size, height: size }}><Icon name={icon} size={iconSize ?? Math.round(size * 0.48)} /></span>
}

/** 功能入口（金剛區）：方塊＋文字 */
export function Entry({ href, color, icon, label, size = 52 }: { href: string; color: TileColor; icon: IconName; label: string; size?: number }) {
  return (
    <Link href={href} className="flex flex-col items-center gap-1.5 text-center text-xs font-medium text-ink transition active:scale-95 sm:text-[13px]">
      <Tile color={color} icon={icon} size={size} />{label}
    </Link>
  )
}

/** 放射刻度環：完成的刻度是電光藍；total 超過 40 時按比例畫 40 格 */
export function Gauge({ value, total, size = 84, children }: { value: number; total: number; size?: number; children?: React.ReactNode }) {
  const n = Math.max(1, Math.min(40, total))
  const done = total > 0 ? Math.min(n, Math.round((value / total) * n)) : 0
  const c = size / 2, r2 = size * 0.47, r1 = size * 0.35
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${value} / ${total}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        {Array.from({ length: n }, (_, i) => (
          <line key={i} x1={c} y1={c - r2} x2={c} y2={c - r1} strokeWidth={size * 0.05} strokeLinecap="round"
            stroke={i < done ? '#3155ff' : '#e6e1d4'} transform={`rotate(${(i * 360) / n} ${c} ${c})`} />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

/** 圓形徽章（段考倒數天數）：白底墨黑描邊 */
export function HexBadge({ value, sub, size = 58 }: { value: React.ReactNode; sub: string; size?: number }) {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center rounded-full border-[3px] border-ink bg-white text-ink"
      style={{ width: size, height: size }}>
      <div className="font-head font-black leading-none" style={{ fontSize: size * 0.4 }}>{value}</div>
      <div className="font-head text-[9px] font-black">{sub}</div>
    </div>
  )
}

/** 頁首裝飾：右上角藍橙綠斜紋 */
export function HeroDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute right-2 top-3 hidden sm:block">
      <Stripes h={14} />
    </div>
  )
}
