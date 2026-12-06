'use client'

// 學習進度 → 題型進度：各科題庫所有題型（含沒練過的），量化已熟練／還沒練

import PracticeStatus from '@/components/PracticeStatus'
import ProgressTabs from '@/components/ProgressTabs'

export default function ProgressPage() {
  return (
    <div>
      <ProgressTabs />
      <div className="card overflow-hidden">
        <PracticeStatus />
      </div>
    </div>
  )
}
