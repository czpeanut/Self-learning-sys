'use client'

import { useEffect, useState } from 'react'
import { currentUser } from '@/lib/accounts'
import { type SyncStatus, getSyncStatus, onSyncStatus } from '@/lib/cloud-sync'
import { doLogout } from './LoginGate'

const SYNC: Record<SyncStatus, { icon: string; title: string }> = {
  idle: { icon: '☁️', title: '紀錄已存到雲端' },
  syncing: { icon: '⏳', title: '正在同步紀錄…' },
  offline: { icon: '⚠️', title: '連不上雲端，紀錄先存在這台裝置，連線後自動上傳' },
}

export default function UserChip({ compact = false }: { compact?: boolean }) {
  const [name, setName] = useState('')
  const [cloud, setCloud] = useState(false)
  const [sync, setSync] = useState<SyncStatus>('idle')
  useEffect(() => {
    const u = currentUser()
    setName(u?.name ?? '')
    setCloud(!!u?.cloud)
    setSync(getSyncStatus())
    return onSyncStatus(setSync)
  }, [])
  if (!name) return null
  const onClick = () => { if (confirm(`${name}，要登出嗎？`)) doLogout() }
  const title = cloud ? `${name} · ${SYNC[sync].title}；點一下登出` : `${name} · 點一下登出`
  if (compact) {
    // 平板／桌機左側導覽底部：頭像（姓名第一個字）＋姓名，同步狀態用小圓點
    return (
      <button onClick={onClick} title={title} aria-label={title}
        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm font-bold hover:bg-ink/[.04]">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-brand-100 text-brand-600">
          {name.slice(0, 1)}
          {cloud && <span className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${sync === 'offline' ? 'bg-amber-400' : sync === 'syncing' ? 'bg-sky-400' : 'bg-lime'}`} />}
        </span>
        <span className="min-w-0 truncate">{name}</span>
      </button>
    )
  }
  return (
    <button onClick={onClick} title={title}
      className="flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm font-bold hover:bg-ink/5">
      <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-brand-100 text-xs text-brand-600">{name.slice(0, 1)}</span>
      {name}{cloud && <span aria-label={SYNC[sync].title} className="text-xs">{SYNC[sync].icon}</span>}
    </button>
  )
}
