'use client'

// K書讀書室：計時中每 30 秒回報一次（/api/presence），同時拿回現在誰在讀。
// 裝置帳號模式（沒有雲端）只有自己。

import { useEffect, useState } from 'react'
import { CLOUD } from './auth-shared'
import { getProfile } from './storage'
import { authFetch } from './supabase'
import type { StudyDay } from './types'

export type Person = { me: boolean; name: string; subject: string; topic: string | null; kind: 'focus' | 'break'; since: string }
const BEAT_MS = 30000

export function usePresence(active: StudyDay['active'] | undefined): { people: Person[]; online: boolean } {
  const [people, setPeople] = useState<Person[]>([])
  const [online, setOnline] = useState(false)
  const key = active ? `${active.start}|${active.kind}|${active.subject}|${active.topic ?? ''}` : ''

  useEffect(() => {
    const self: Person[] = active ? [{ me: true, name: getProfile().name || '我', subject: active.subject, topic: active.topic ?? null, kind: active.kind, since: new Date(active.start).toISOString() }] : []
    if (!CLOUD) { setPeople(self); return }
    let stop = false
    const tick = async () => {
      try {
        if (active) await authFetch('/api/presence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: true, subject: active.subject, topic: active.topic, kind: active.kind, startedAt: active.start }) })
        const r = await authFetch('/api/presence')
        if (!r.ok) throw new Error()
        const j = await r.json() as { people: Person[] }
        if (!stop) { setPeople(j.people); setOnline(true) }
      } catch { if (!stop) { setPeople(self); setOnline(false) } }
    }
    tick()
    const t = setInterval(tick, BEAT_MS)
    return () => { stop = true; clearInterval(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // 計時結束 → 告訴伺服器離開
  useEffect(() => {
    if (!CLOUD || active) return
    authFetch('/api/presence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: false }) }).catch(() => {})
  }, [active])

  return { people, online }
}
