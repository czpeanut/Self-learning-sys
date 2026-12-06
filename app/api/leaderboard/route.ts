import { NextResponse } from 'next/server'
import { fail, handle, must } from '@/lib/api-util'
import { type Board, type RankInput, BOARDS, buildRanking, taipeiToday, windowDates } from '@/lib/leaderboard'
import { createServiceClient, getAuthedUser, resolveRole } from '@/lib/server-auth'
import type { DayLog } from '@/lib/storage'
import type { StudyDay } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 排行榜：全館學生近 7 天（student_store 的 activity、studydays/<日期> 列）；名字遮罩，只有自己全名

export const GET = handle(async req => {
  const u = await getAuthedUser(req)
  if (!u) return fail('請先登入', 401)
  const me = await resolveRole(u)
  if (me.role === 'blocked') return fail('沒有權限', 403)
  const q = new URL(req.url).searchParams.get('board')
  const board: Board = BOARDS.some(b => b.id === q) ? (q as Board) : 'answered'
  const today = taipeiToday()
  const db = createServiceClient()
  const students = must<{ id: string; user_id: string; display_name: string }[]>(await db.from('students').select('id, user_id, display_name').eq('disabled', false))
  const keys = ['activity', ...windowDates(today).map(d => `studydays/${d}`)]
  const rows = students.length ? must<{ user_id: string; key: string; value: unknown }[]>(await db.from('student_store').select('user_id, key, value').in('key', keys).in('user_id', students.map(s => s.user_id))) : []
  const list: RankInput[] = students.map(s => {
    const mine = rows.filter(r => r.user_id === s.user_id)
    const act = mine.find(r => r.key === 'activity')?.value
    return {
      id: s.id, name: s.display_name,
      activity: Array.isArray(act) ? (act as DayLog[]) : [],
      days: mine.filter(r => r.key.startsWith('studydays/')).map(r => r.value as StudyDay),
    }
  })
  const ranking = buildRanking(list, me.studentId ?? null, today, board)
  return NextResponse.json({ board, today, total: ranking.length, top: ranking.slice(0, 30), me: ranking.find(r => r.me) ?? null })
})
