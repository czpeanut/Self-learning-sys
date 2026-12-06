// ── 排行榜（純函式）：近 7 天的練習題數、專注分鐘、連續天數 ──────────────────
//
// 伺服器（/api/leaderboard）從各學生的 activity、studydays 列組資料；裝置帳號模式只有自己一人。
// 名字一律遮罩（王○明），只有自己顯示全名。

import type { DayLog } from './storage'
import type { StudyDay } from './types'

export type Board = 'answered' | 'focus' | 'streak'
export const BOARDS: { id: Board; label: string; unit: string }[] = [
  { id: 'answered', label: '練習題數', unit: '題' },
  { id: 'focus', label: '專注時間', unit: '分' },
  { id: 'streak', label: '連續天數', unit: '天' },
]
export const WINDOW_DAYS = 7
/** 伺服器用：台灣時間的今天 */
export const taipeiToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' })

export type RankInput = { id: string; name: string; activity: DayLog[]; days: Pick<StudyDay, 'date' | 'blocks'>[] }
export type RankRow = { id: string; name: string; me: boolean; rank: number; answered: number; correct: number; focus: number; streak: number }

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** today 往前 n 天（含今天）的日期字串 */
export function windowDates(today: string, n = WINDOW_DAYS): string[] {
  const [y, m, d] = today.split('-').map(Number)
  return Array.from({ length: n }, (_, i) => ymd(new Date(y, m - 1, d - i)))
}

/** 王小明 → 王○明；兩個字 → 王○；英文帳號留首尾 */
export function maskName(name: string): string {
  const s = Array.from(name.trim())
  if (s.length <= 1) return s.join('') || '同學'
  if (s.length === 2) return `${s[0]}○`
  return `${s[0]}${'○'.repeat(Math.min(s.length - 2, 2))}${s[s.length - 1]}`
}

/** 有練習或有專注的天，從今天（或昨天）往回連續幾天 */
function streakOf(active: Set<string>, today: string): number {
  const dates = windowDates(today, 400)
  let i = active.has(dates[0]) ? 0 : 1
  let n = 0
  while (i < dates.length && active.has(dates[i])) { n++; i++ }
  return n
}

export function buildRanking(list: RankInput[], meId: string | null, today: string, board: Board): RankRow[] {
  const win = new Set(windowDates(today))
  const rows = list.map(s => {
    const act = s.activity.filter(l => win.has(l.date))
    const focusMs = s.days.filter(d => win.has(d.date)).flatMap(d => d.blocks ?? []).filter(b => b.kind === 'focus').reduce((t, b) => t + Math.max(0, b.end - b.start), 0)
    const activeDays = new Set([...s.activity.filter(l => l.answered > 0).map(l => l.date), ...s.days.filter(d => (d.blocks ?? []).some(b => b.kind === 'focus')).map(d => d.date)])
    const me = s.id === meId
    return {
      id: s.id, me, name: me ? s.name : maskName(s.name), rank: 0,
      answered: act.reduce((t, l) => t + l.answered, 0),
      correct: act.reduce((t, l) => t + l.correct, 0),
      focus: Math.round(focusMs / 60000),
      streak: streakOf(activeDays, today),
    }
  })
  const val = (r: RankRow) => r[board]
  // 沒有成績的不上榜（自己除外）；同分同名次
  const ranked = rows.filter(r => val(r) > 0 || r.me).sort((a, b) => val(b) - val(a) || (a.me ? -1 : b.me ? 1 : 0))
  ranked.forEach((r, i) => { r.rank = i > 0 && val(ranked[i - 1]) === val(r) ? ranked[i - 1].rank : i + 1 })
  return ranked
}
