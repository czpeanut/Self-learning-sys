import { NextResponse } from 'next/server'
import { fail, handle, must, readJSON } from '@/lib/api-util'
import { maskName } from '@/lib/leaderboard'
import { createServiceClient, getAuthedUser, getStudentUser, resolveRole } from '@/lib/server-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// K書讀書室：番茄鐘計時中的學生（study_presence）。POST＝心跳／離開；GET＝現在誰在讀（名字遮罩）

const ALIVE_MS = 2 * 60 * 1000
type Row = { student_id: string; display_name: string; subject: string; topic: string | null; kind: 'focus' | 'break'; started_at: string; last_seen: string }

export const GET = handle(async req => {
  const u = await getAuthedUser(req)
  if (!u) return fail('請先登入', 401)
  const me = await resolveRole(u)
  if (me.role === 'blocked') return fail('沒有權限', 403)
  const since = new Date(Date.now() - ALIVE_MS).toISOString()
  const rows = must<Row[]>(await createServiceClient().from('study_presence').select('*').gte('last_seen', since))
  rows.sort((a, b) => a.started_at.localeCompare(b.started_at))
  return NextResponse.json({
    count: rows.length,
    people: rows.map(r => ({ me: r.student_id === me.studentId, name: r.student_id === me.studentId ? r.display_name : maskName(r.display_name), subject: r.subject, topic: r.topic, kind: r.kind, since: r.started_at })),
  })
})

export const POST = handle(async req => {
  const me = await getStudentUser(req)
  if (!me) return fail('請先用學生帳號登入', 401)
  const b = await readJSON<{ active?: boolean; subject?: string; topic?: string; kind?: string; startedAt?: number }>(req)
  if (!b) return fail('資料格式錯誤')
  const db = createServiceClient()
  if (!b.active) {
    must(await db.from('study_presence').delete().eq('student_id', me.studentId))
    return NextResponse.json({ ok: true })
  }
  const subject = String(b.subject ?? '').slice(0, 20) || '其他'
  const topic = b.topic ? String(b.topic).slice(0, 40) : null
  const kind = b.kind === 'break' ? 'break' : 'focus'
  const started = Number(b.startedAt) > 0 ? new Date(Number(b.startedAt)).toISOString() : new Date().toISOString()
  must(await db.from('study_presence').upsert({ student_id: me.studentId, display_name: me.displayName ?? '同學', subject, topic, kind, started_at: started, last_seen: new Date().toISOString() }, { onConflict: 'student_id' }))
  return NextResponse.json({ ok: true })
})
