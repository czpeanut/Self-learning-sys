// ── 學習類型（純函式）：把學習習慣分析（lib/learning-profile.ts）套上人格外皮 ──────────
//
// 像 MBTI 一樣給每種作答風格一個好聽、抽象的名字（衝鋒者、深思者…），不說「強／弱」，
// 對粗心或反應慢的同學也不刺耳；類型只描述作答方式，不評價能力。
// 四字代碼：節奏（快／穩）× 準度（準／探）× 節律（恆／爆）× 耐力（長／短）

import type { LearningProfile } from './learning-profile'

export type PersonaId = 'swift' | 'sage' | 'charger' | 'builder' | 'keeper' | 'recharger' | 'explorer' | 'blaze' | 'sprinter' | 'burst' | 'traveler'

export type Persona = {
  id: PersonaId
  name: string            // 衝鋒者
  en: string              // Charger
  emblem: string          // 一個字的徽章
  color: 'lime' | 'sky' | 'orange' | 'green' | 'violet' | 'yellow' | 'pink' | 'blue' | 'slate'
  tagline: string         // 一句話
  strengths: string[]     // 你的天賦
  upgrade: string[]       // 升級祕訣
}

export const PERSONAS: Record<PersonaId, Omit<Persona, 'id'>> = {
  swift: { name: '疾風者', en: 'Swift', emblem: '風', color: 'sky', tagline: '又快又準，題目一來就看穿', strengths: ['反應快', '基礎穩'], upgrade: ['挑戰進階難度', '練混合題型，保持手感'] },
  sage: { name: '深思者', en: 'Sage', emblem: '思', color: 'violet', tagline: '想清楚才出手，答案很可靠', strengths: ['細心', '正確率高'], upgrade: ['熟悉的題型限時完成', '把常用解法練成直覺'] },
  charger: { name: '衝鋒者', en: 'Charger', emblem: '鋒', color: 'orange', tagline: '出手快、敢挑戰的行動派', strengths: ['速度快', '不怕難題'], upgrade: ['作答前先圈關鍵字', '送出前用 5 秒檢查'] },
  builder: { name: '築基者', en: 'Builder', emblem: '基', color: 'green', tagline: '一磚一瓦打地基，越蓋越穩', strengths: ['肯花時間', '願意面對難題'], upgrade: ['卡住的題型先看講解', '看懂後做 2–3 題基礎題'] },
  keeper: { name: '守衡者', en: 'Keeper', emblem: '衡', color: 'blue', tagline: '速度和正確率都剛剛好', strengths: ['節奏平均', '表現穩定'], upgrade: ['挑一個弱項題型特訓', '每天固定練習量'] },
  recharger: { name: '蓄能者', en: 'Recharger', emblem: '能', color: 'yellow', tagline: '能量正在累積，準備大爆發', strengths: ['有潛力', '短時間就能進入狀況'], upgrade: ['一次練 8–10 題就好', '不會就看提示，別用猜的'] },
  explorer: { name: '冒險家', en: 'Explorer', emblem: '探', color: 'pink', tagline: '自信滿滿，勇於嘗試', strengths: ['有自信', '敢下判斷'], upgrade: ['有把握卻錯的題先檢討', '寫下「我原本以為…」'] },
  blaze: { name: '熱血者', en: 'Blaze', emblem: '焰', color: 'pink', tagline: '全力投入，情緒跟著題目起伏', strengths: ['投入度高', '很在乎結果'], upgrade: ['錯了先停 10 秒', '連錯兩題就喝口水'] },
  sprinter: { name: '短跑家', en: 'Sprinter', emblem: '速', color: 'lime', tagline: '短時間爆發力驚人', strengths: ['開頭專注度高', '進入狀況快'], upgrade: ['用番茄鐘分段 25 分鐘', '每波做完就休息'] },
  burst: { name: '爆發者', en: 'Burst', emblem: '爆', color: 'orange', tagline: '關鍵時刻火力全開', strengths: ['衝刺力強', '目標明確'], upgrade: ['每天固定練 15–20 題', '分散練習記得更久'] },
  traveler: { name: '旅行者', en: 'Traveler', emblem: '旅', color: 'slate', tagline: '旅程剛開始，多練幾題就揭曉你的類型', strengths: [], upgrade: ['先練滿 20 題'] },
}

/** 學習習慣的模式 → 學習類型 */
const FROM_PATTERN: Record<string, PersonaId> = {
  fluent: 'swift', reflective: 'sage', impulsive: 'charger', gap: 'builder', steady: 'keeper',
  disengaged: 'recharger', overconfident: 'explorer', tilt: 'blaze', fatigue: 'sprinter', cramming: 'burst',
}
const FROM_QUADRANT: Record<string, PersonaId> = { fluent: 'swift', reflective: 'sage', impulsive: 'charger', struggling: 'builder', balanced: 'keeper' }

export type PersonaResult = Persona & { code: string; axes: { label: string; pick: string; other: string }[]; secondary: Persona | null }

const make = (id: PersonaId): Persona => ({ id, ...PERSONAS[id] })

export function personaOf(p: LearningProfile): PersonaResult {
  const ids = p.patterns.map(x => FROM_PATTERN[x.id]).filter((x): x is PersonaId => !!x)
  const q = p.tempo.quadrant
  const main: PersonaId = ids[0] ?? (q ? FROM_QUADRANT[q] : 'traveler')
  const second = ids.find(x => x !== main) ?? null
  const lv = (id: string) => p.indicators.find(i => i.id === id)?.level
  const axes = [
    { label: '節奏', pick: p.tempo.relSpeed == null ? '？' : p.tempo.relSpeed < 0.9 ? '快' : '穩', other: p.tempo.relSpeed == null ? '' : p.tempo.relSpeed < 0.9 ? '穩' : '快' },
    { label: '準度', pick: p.tempo.accuracy == null ? '？' : p.tempo.accuracy >= 0.7 ? '準' : '探', other: p.tempo.accuracy == null ? '' : p.tempo.accuracy >= 0.7 ? '探' : '準' },
    { label: '節律', pick: lv('review') === 'na' || lv('review') == null ? '？' : p.patterns.some(x => x.id === 'cramming') ? '爆' : '恆', other: '' },
    { label: '耐力', pick: lv('fatigue') === 'na' || lv('fatigue') == null ? '？' : p.patterns.some(x => x.id === 'fatigue') ? '短' : '長', other: '' },
  ].map(a => ({ ...a, other: a.other || ({ 爆: '恆', 恆: '爆', 短: '長', 長: '短' } as Record<string, string>)[a.pick] || '' }))
  return { ...make(main), code: axes.map(a => a.pick).join(''), axes, secondary: second ? make(second) : null }
}
