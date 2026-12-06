// 引擎與離線出題器的自我檢測：npm test
//  1. 每個離線產生器 × 3 種難度 × 300 次：選項 4 個且不重複、正解在範圍內、題幹無 NaN/undefined
//  2. 模擬學生：知識點真實能力不同，檢查多波練習後「弱點被加重出題」且掌握度往真實能力收斂
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cleanCard, cleanVisual } from '../lib/concept'
import { PREREQ, prereqUnits } from '../lib/prereq'
import * as S from '../lib/scan'
import * as W from '../lib/workbook'
import { expectedCorrect, planNextRound, updateMastery, newMastery, allocate } from '../lib/engine'
import { generateOffline, hasGenerator } from '../lib/generators'
import { getChapters, getKnowledgePoints } from '../lib/taxonomy'
import type { Difficulty, KPMastery, KPRef, Question, Session } from '../lib/types'
import { DEFAULT_SETTINGS, kpKey } from '../lib/types'

let checked = 0
const genKPs: KPRef[] = []
for (const chapter of getChapters('數學')) {
  for (const kp of getKnowledgePoints('數學', chapter)) {
    if (!hasGenerator('數學', kp)) continue
    genKPs.push({ subject: '數學', chapter, kp })
    for (const d of [1, 2, 3] as Difficulty[]) {
      for (let i = 0; i < 300; i++) {
        const q = generateOffline('數學', kp, d)!
        const ctx = `${kp} d=${d}: ${q.stem} | ${q.options.join(' / ')}`
        assert.equal(q.options.length, 4, ctx)
        assert.equal(new Set(q.options).size, 4, `選項重複 ${ctx}`)
        assert.ok(q.answerIndex >= 0 && q.answerIndex < 4, ctx)
        for (const t of [q.stem, q.explanation, ...q.options]) assert.ok(!/NaN|undefined|Infinity/.test(t), `異常文字 ${ctx}`)
        checked++
      }
    }
  }
}
console.log(`✓ 離線產生器：${genKPs.length} 個知識點（全部可在 taxonomy 找到），${checked} 題檢查通過`)

assert.deepEqual(allocate([10, 1], 5, 3), [3, 2])
assert.equal(allocate([5, 5, 5], 8, 4).reduce((a, b) => a + b, 0), 8)

// 模擬：3 個知識點，真實能力 90 / 60 / 25
const scope = genKPs.slice(0, 3)
const trueSkill: Record<string, number> = { [kpKey(scope[0])]: 90, [kpKey(scope[1])]: 60, [kpKey(scope[2])]: 25 }
let rng = 42
const rand = () => ((rng = (rng * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)

let mastery: Record<string, KPMastery> = {}
const session: Session = {
  id: 't', mode: 'practice', subject: '數學', scope, settings: { ...DEFAULT_SETTINGS, maxRounds: 6, questionsPerRound: 9 },
  rounds: [], masteryBefore: {}, status: 'active', createdAt: 0,
}
for (;;) {
  const step = planNextRound(session, mastery)
  if ('done' in step) { console.log(`  模擬結束：${step.done}，共 ${session.rounds.length} 波`); break }
  const questions: Question[] = step.plan.flatMap(p => Array.from({ length: p.count }, (_, i) => ({
    id: `${session.rounds.length}-${p.kp}-${i}`, ...p, stem: 's', options: ['a', 'b', 'c', 'd'], answerIndex: 0, explanation: '', source: 'generator' as const,
  })))
  const answers = questions.map(q => {
    const correct = rand() < expectedCorrect(trueSkill[kpKey(q)], q.difficulty)
    const a = { questionId: q.id, chosen: correct ? 0 : 1, correct, confidence: 'sure' as const, usedHint: false, timeMs: 30000 }
    mastery = { ...mastery, [kpKey(q)]: updateMastery(mastery[kpKey(q)] ?? newMastery(q), q, a) }
    return a
  })
  const dist = step.plan.map(p => `${p.kp}×${p.count}(難${p.difficulty})`).join('、')
  console.log(`  第 ${session.rounds.length + 1} 波：${dist} → ${answers.filter(a => a.correct).length}/${answers.length}`)
  session.rounds.push({ index: session.rounds.length + 1, plan: step.plan, questions, answers, startedAt: 0 })
}
const final = scope.map(r => Math.round(mastery[kpKey(r)].score))
console.log(`  最終掌握度（真實能力 90/60/25）：${final.join(' / ')}`)
assert.ok(final[0] > final[2], '強項掌握度應高於弱項')
const weakCount = session.rounds.slice(1).flatMap(r => r.questions).filter(q => kpKey(q) === kpKey(scope[2])).length
const strongCount = session.rounds.slice(1).flatMap(r => r.questions).filter(q => kpKey(q) === kpKey(scope[0])).length
assert.ok(weakCount > strongCount, `弱項應被加重出題（弱 ${weakCount} vs 強 ${strongCount}）`)
console.log(`✓ 自適應：第 2 波起弱項出 ${weakCount} 題、強項出 ${strongCount} 題`)

// ── 家長日報 ──
import { buildDailyReport, dailyReportText } from '../lib/daily-report'
import type { StudyDay } from '../lib/types'
{
  const t0 = new Date('2026-09-20T15:00:00').getTime()
  const min = 60000
  const day: StudyDay = {
    date: '2026-09-20', checkInAt: t0, checkOutAt: t0 + 240 * min, seat: 'A12',
    plan: { subjects: ['數學', '英文'], targetMinutes: 90, targetQuestions: 20, note: '寫完講義 3-2' },
    blocks: [
      { start: t0 + 5 * min, end: t0 + 55 * min, subject: '數學', kind: 'focus', plannedMin: 50, distractions: 1, completed: true },
      { start: t0 + 55 * min, end: t0 + 60 * min, subject: '休息', kind: 'break', plannedMin: 5, distractions: 0, completed: true },
      { start: t0 + 60 * min, end: t0 + 85 * min, subject: '英文', kind: 'focus', plannedMin: 25, distractions: 0, completed: true },
    ],
    reflection: { mood: 'frustrated', learned: '配方法', stuck: '應用題列式' },
  }
  const r = buildDailyReport({ date: day.date, studentName: '小明', day, sessions: [], log: { date: day.date, answered: 24, correct: 10, minutes: 30 }, asks: [], now: t0 + 260 * min })
  assert.equal(r.focus.minutes, 75)
  assert.equal(r.stayMinutes, 240)
  assert.deepEqual(r.focus.bySubject.map(s => s.subject), ['數學', '英文'])
  assert.deepEqual(r.goals.map(g => g.met), [false, true])
  assert.ok(r.alerts.some(a => a.text.includes('專注計時只有')), '在館久但專注少要提醒')
  assert.ok(r.alerts.some(a => a.text.includes('正確率 42%')), '正確率低要提醒')
  assert.ok(r.alerts.some(a => a.text.includes('卡住了')), '心情卡住要提醒')
  assert.ok(r.tipsForParent[0].includes('先聽聽哪裡卡住'))
  const text = dailyReportText(r)
  assert.ok(text.startsWith('📚 小明 9/20 學習日報') && text.includes('專注 1 小時 15 分'), text)
  const absent = buildDailyReport({ date: '2026-09-21', studentName: '', day: null, sessions: [], log: undefined, asks: [] })
  assert.equal(absent.attended, false)
  console.log('✓ 家長日報：時數統計、目標達成、提醒規則、LINE 文字格式')
}

// ── 問 AI：答案字母擷取、解題提示詞、日報「仍不懂」提醒 ──
import { answerLetter } from '../lib/tutor'
import { buildSolvePrompt, extractAnswer } from '../lib/solve'
import type { AskRecord } from '../lib/types'
{
  assert.equal(answerLetter('(B)'), 1)
  assert.equal(answerLetter('（Ｃ）'), 2)
  assert.equal(answerLetter('D'), 3)
  assert.equal(answerLetter('$x=3$'), null)
  assert.equal(extractAnswer('**思路**\n移項\n\n**步驟**\n1. $x=3$\n\n**答案**\n(C)\n'), '(C)')
  const p = buildSolvePrompt('數學', '三角形與全等', '求 x')
  assert.ok(p.includes('**思路**') && p.includes('```figure') && p.includes('求 x'), '解題提示詞應與 student-app 相同（含 figure 規格）')
  assert.ok(!buildSolvePrompt('英文', '單字能力', 'q').includes('```figure'), '非數學不畫圖')

  const q = (kp: string): Question => ({ id: kp, subject: '數學', chapter: '一元一次方程式', kp, difficulty: 2, stem: 's', options: ['a', 'b', 'c', 'd'], answerIndex: 0, explanation: '', source: 'ai' })
  const ask = (kp: string, understood: boolean | null, n = 0): AskRecord => ({ questionId: kp, question: q(kp), createdAt: 0, updatedAt: 0, solution: 'x', followups: Array.from({ length: n }, () => ({ q: '?', a: '!', at: 0 })), understood })
  const r = buildDailyReport({ date: '2026-09-22', studentName: '', day: null, sessions: [], log: undefined, asks: [ask('移項', true), ask('去括號', false, 2), ask('去分母', null)] })
  assert.deepEqual(r.ai, { solved: 3, followups: 2, understood: 1, stuck: 1, stuckTopics: ['去括號'] })
  assert.ok(r.alerts.some(a => a.text.includes('看完 AI 解說仍不懂（去括號）')))
  assert.ok(r.tipsForParent.some(t => t.includes('可能需要協助')))
  console.log('✓ 問 AI：答案擷取、解題提示詞、仍不懂提醒')
}

// ── 段考：日期推算、主流範圍、準備度 ──
import { daysUntil, examUnits, inferExam, mainstreamUnits, type ScopeData } from '../lib/exam'
import { computeReadiness, needToMaster, type PoolCatalog } from '../lib/readiness'
import scopes from '../lib/data/exam-scopes.json'
import type { Attempt } from '../lib/types'
{
  const d = (s: string) => new Date(s + 'T09:00:00')
  const pick = (s: string, g = 7) => { const r = inferExam(d(s), g); return `${r.semester}-${r.seq}` }
  assert.equal(pick('2026-09-05'), '1-1')
  assert.equal(pick('2026-10-17'), '1-1', '10/17 還在第 1 次段考前後')
  assert.equal(pick('2026-10-25'), '1-2', '第 1 次考完幾天後換第 2 次')
  assert.equal(pick('2026-12-20'), '1-3')
  assert.equal(pick('2027-01-10'), '1-3', '1 月中的段考屬於上學期')
  assert.equal(pick('2027-02-15'), '2-1')
  assert.equal(pick('2027-05-01'), '2-2')
  assert.equal(pick('2027-06-10'), '2-3')
  assert.equal(pick('2027-04-10', 9), '2-2', '國三下只有兩次段考')
  assert.equal(pick('2027-07-15'), '1-1', '暑假 → 下學年上學期第 1 次')
  assert.equal(daysUntil({ grade: 7, semester: 1, seq: 1, examDate: '2026-10-20' }, d('2026-10-17')), 3)

  // 主流範圍：數學七上第 1 次＝第 1 章（統計資料應呈現這個事實）
  const s = examUnits(scopes as ScopeData, '數學', 7, 1, 1, '翰林')!
  assert.ok(s.docs >= 30)
  const main = mainstreamUnits(s.units)
  assert.ok(main.length >= 3 && main.every(c => c.startsWith('1-')), `七上第 1 次主流範圍應為第 1 章，得到 ${main}`)
  assert.ok(mainstreamUnits(examUnits(scopes as ScopeData, '數學', 7, 1, 2, '翰林')!.units).every(c => c.startsWith('2-')), '第 2 次段考不累計第 1 章')

  // 準備度
  assert.equal(needToMaster(0, []), 4)
  assert.equal(needToMaster(3, [true, true, true]), 1)
  assert.equal(needToMaster(4, [false, false, true, true, true]), 1, '最近 5 題要 ≥80%')
  const cat: PoolCatalog = {
    book: '7-1', bookName: '七上',
    units: [{ code: '1-1', title: '正數與負數', types: [
      { code: 'T01', name: '常考題型', desc: '', n: 50 }, { code: 'T02', name: '冷門題型', desc: '', n: 10 }, { code: 'OTHER', name: '其他題型', desc: '', n: 5 },
    ] }],
    freq: { '1': { docs: 60, perPaper: { '1-1:T01': 3, '1-1:T02': 0.5, '1-1:OTHER': 1 } } },
  }
  const now = Date.now()
  const att = (qid: string, type: string, correct: boolean, ago = 0): Attempt =>
    ({ qid, book: '7-1', unit: '1-1', type, correct, at: now - ago, timeMs: 30000, confidence: 'sure', usedHint: false })
  const empty = computeReadiness({ cat, units: ['1-1'], attempts: [], daysLeft: 10, now })
  assert.equal(empty.readiness, 0)
  assert.equal(empty.examLoad, 3.5, '其他題型不計入')
  assert.equal(empty.gaps[0].type, 'T01', '段考常出的題型缺口排最前')
  assert.equal(empty.needTotal, 8)
  assert.equal(empty.perDay, 2)
  const mastered = computeReadiness({ cat, units: ['1-1'], attempts: ['a', 'b', 'c', 'd'].map(q => att(q, 'T01', true)), daysLeft: 10, now })
  assert.equal(mastered.rows.find(r => r.type === 'T01')!.status, 'mastered')
  assert.ok(Math.abs(mastered.readiness - 3 / 3.5) < 1e-9, '常考題型熟練 → 準備度 3/3.5')
  const repeat = computeReadiness({ cat, units: ['1-1'], attempts: ['a', 'a', 'a', 'a'].map(q => att(q, 'T01', true)), daysLeft: 10, now })
  assert.equal(repeat.rows.find(r => r.type === 'T01')!.status, 'learning', '同一題重複答對不算 4 題')
  const stale = computeReadiness({ cat, units: ['1-1'], attempts: ['a', 'b', 'c', 'd'].map(q => att(q, 'T01', true, 30 * 86400000)), daysLeft: 10, now })
  assert.equal(stale.rows.find(r => r.type === 'T01')!.status, 'stale')
  console.log('✓ 段考：日期推算、主流範圍（真實統計）、準備度與缺口')
}

// ── 學習行為剖析：模擬不同類型的學生，檢查辨識結果 ──
import { PERSONAS, personaOf } from '../lib/persona'
import { buildLearningProfile, type AnswerEvent as PEvent, type ProfileInput } from '../lib/learning-profile'
{
  let seed = 7
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
  const day = (i: number) => `2026-10-${String(1 + i).padStart(2, '0')}`
  type Spec = { n: number; time: (i: number, prevWrong: boolean) => number; correct: (i: number, skill: string) => boolean; conf?: (c: boolean) => 'sure' | 'unsure' | 'guess'; skills?: string[]; days?: number; perSession?: number; hint?: number }
  const make = (s: Spec): ProfileInput => {
    const ev: PEvent[] = []
    let prevWrong = false
    for (let i = 0; i < s.n; i++) {
      const skills = s.skills ?? ['A', 'B', 'C', 'D']
      const skill = skills[i % skills.length]
      const c = s.correct(i, skill)
      const per = s.perSession ?? 10
      ev.push({ session: `s${Math.floor(i / per)}`, order: i % per, day: day(Math.floor(i / per) % (s.days ?? 10)), timeMs: s.time(i, prevWrong),
        correct: c, skipped: false, confidence: s.conf ? s.conf(c) : c ? 'sure' : 'unsure', usedHint: rnd() < (s.hint ?? 0), difficulty: 2, skill, skillName: `題型${skill}` })
      prevWrong = !c
    }
    return { events: ev, asks: [], review: { overdue: 0, resolved: 0, total: 0 }, focus: { minutes: 0, distractions: 0 }, today: '2026-10-12' }
  }
  const ids = (p: ReturnType<typeof buildLearningProfile>) => p.patterns.map(x => x.id)

  // 衝動型：作答很快（約 0.3 倍參考時間），會的題型也常錯、錯後不放慢
  const impulsive = buildLearningProfile(make({ n: 80, time: () => 20000 + rnd() * 6000, correct: () => rnd() < 0.5 }))
  assert.equal(impulsive.tempo.quadrant, 'impulsive')
  assert.ok(ids(impulsive).includes('impulsive') && impulsive.calmMode, `衝動型：${ids(impulsive)}`)
  assert.equal(impulsive.advice[0].priority, 1)

  // 觀念缺口：慢，題型 D 幾乎全錯、其他都對 → 系統性錯誤＋原地打轉
  const gap = buildLearningProfile(make({ n: 80, time: () => 100000 + rnd() * 20000, correct: (_i, k) => (k === 'D' ? rnd() < 0.1 : rnd() < 0.95) }))
  assert.ok(ids(gap).includes('gap'), `觀念缺口：${ids(gap)}`)
  assert.ok(gap.struggling.some(s => s.skill === 'D'), '題型 D 應判為原地打轉')
  assert.ok(gap.advice.some(a => a.id === 'concept'))

  // 投入不足：三成題目 2 秒就作答
  const dis = buildLearningProfile(make({ n: 60, time: i => (i % 3 === 0 ? 2000 : 60000), correct: i => (i % 3 === 0 ? rnd() < 0.25 : rnd() < 0.8) }))
  assert.ok(ids(dis).includes('disengaged'), `投入不足：${ids(dis)}`)

  // 高估自己：全部標「有把握」，錯 40%
  const over = buildLearningProfile(make({ n: 60, time: () => 60000, correct: () => rnd() < 0.6, conf: () => 'sure' }))
  assert.ok(ids(over).includes('overconfident'), `高估自己：${ids(over)}`)

  // 流暢熟練：快又準、分散在 10 天
  const fluent = buildLearningProfile(make({ n: 80, time: () => 25000, correct: () => rnd() < 0.92 }))
  assert.equal(fluent.tempo.quadrant, 'fluent')
  assert.ok(ids(fluent).includes('fluent') && !fluent.calmMode, `流暢：${ids(fluent)}`)

  // 集中衝刺：80 題都在同一天
  const cram = buildLearningProfile(make({ n: 80, time: () => 60000, correct: () => rnd() < 0.75, days: 1 }))
  assert.ok(ids(cram).includes('cramming'), `集中衝刺：${ids(cram)}`)

  // 資料不足時不下判斷
  const few = buildLearningProfile(make({ n: 8, time: () => 20000, correct: () => false }))
  assert.equal(few.enough, false)
  assert.ok(few.indicators.filter(i => i.id === 'tempo' || i.id === 'rapid').every(i => i.level === 'na'))
  // 學習類型（人格外皮）：名稱抽象好聽、不出現強／弱字眼
  assert.equal(personaOf(impulsive).name, '衝鋒者')
  assert.equal(personaOf(gap).name, '築基者')
  assert.equal(personaOf(fluent).name, '疾風者')
  assert.equal(personaOf(few).id, 'traveler', '資料不足＝旅行者')
  assert.equal(personaOf(fluent).code.length, 4)
  assert.ok(personaOf(fluent).code.startsWith('快準'), personaOf(fluent).code)
  for (const pr of Object.values(PERSONAS)) assert.ok(!/弱|差|笨|慢|不足|粗心/.test(pr.name + pr.tagline), `類型用語：${pr.name}`)
  console.log('✓ 學習行為剖析：衝動型、觀念缺口、投入不足、高估自己、流暢、集中衝刺、資料不足；學習類型')
}

// ── 弱項特訓：選題型、原題重做、連續答對達標、原地打轉停止 ──
import { DRILL_STREAK, drillProgress, drillTargets, planDrillRound } from '../lib/drill'
import { buildDayResult } from '../lib/day-result'
{
  const now = new Date('2026-10-18T15:00:00').getTime()
  const [A, B, C] = genKPs
  const mk = (ref: KPRef, id: string, d: Difficulty = 2): Question => ({ ...generateOffline(ref.subject, ref.kp, d)!, subject: ref.subject, chapter: ref.chapter, kp: ref.kp, difficulty: d, source: 'generator', id })
  const wrong = (q: Question, due: boolean) => ({ question: q, wrongCount: 1, lastWrongAt: now - 2 * 86400000, lastAnswer: 0, box: 0, nextReviewAt: due ? now - 1000 : now + 86400000, resolved: false })
  const wrongBook = [wrong(mk(A, 'wa1'), true), wrong(mk(A, 'wa2'), true), wrong(mk(B, 'wb1'), false)]
  const mastery: Record<string, KPMastery> = {
    [kpKey(A)]: { ...newMastery(A), score: 40, attempts: 6, recent: [false, false, true, false, false] },
    [kpKey(B)]: { ...newMastery(B), score: 55, attempts: 4, recent: [true, false, true, true] },
    [kpKey(C)]: { ...newMastery(C), score: 45, attempts: 5, recent: [false, true, false, false, true] },
  }
  const targets = drillTargets({ wrongBook, mastery, now })
  assert.deepEqual(targets.map(t => t.kp), [A.kp, C.kp, B.kp], '錯題多、到期的題型排最前')
  assert.deepEqual(targets[0].wrongIds, ['wa1', 'wa2'])

  const s: Session = {
    id: 'd1', mode: 'drill', subject: '數學', scope: targets, settings: { ...DEFAULT_SETTINGS, maxRounds: 5 }, rounds: [],
    masteryBefore: { [kpKey(A)]: 40, [kpKey(B)]: 55, [kpKey(C)]: 45 }, status: 'active', createdAt: now, drill: { targets },
  }
  const p1 = planDrillRound(s, wrongBook)
  assert.ok('plan' in p1)
  const pa = p1.plan.find(p => p.kp === A.kp)!
  assert.equal(pa.count, DRILL_STREAK)
  assert.equal(pa.difficulty, 1, '第一波降一級難度')
  assert.deepEqual(pa.retry, ['wa1'], '每波重做 1 題原題')
  assert.equal(p1.plan.find(p => p.kp === C.kp)!.retry, undefined, '沒有錯題的題型不重做')

  // 第 1 波：A 全對（原題＋2 題）、B 對錯對、C 全錯
  const play = (plan: typeof p1.plan, res: Record<string, boolean[]>) => {
    const qs: Question[] = [], ans: Session['rounds'][number]['answers'] = []
    for (const p of plan) {
      const ids = [...(p.retry ?? [])]
      while (ids.length < p.count) ids.push(`${p.kp}-${s.rounds.length}-${ids.length}`)
      ids.forEach((id, i) => {
        const q = { ...mk(p, id, p.difficulty), source: (p.retry ?? []).includes(id) ? 'review' as const : 'generator' as const }
        qs.push(q)
        ans.push({ questionId: id, chosen: 0, correct: res[p.kp][i] ?? true, confidence: 'sure', usedHint: false, timeMs: 30000 })
      })
    }
    s.rounds.push({ index: s.rounds.length + 1, plan, questions: qs, answers: ans, startedAt: now - 3600000 + s.rounds.length * 600000 })
  }
  play(p1.plan, { [A.kp]: [true, true, true], [B.kp]: [true, false, true], [C.kp]: [false, false, false] })
  let prog = drillProgress(s)
  assert.equal(prog.find(p => p.kp === A.kp)!.status, 'passed', '連續答對 3 題 → 達標')
  assert.equal(prog.find(p => p.kp === B.kp)!.streak, 1)

  const p2 = planDrillRound(s, wrongBook)
  assert.ok('plan' in p2)
  assert.ok(!p2.plan.some(p => p.kp === A.kp), '達標的題型不再出')
  assert.equal(p2.plan.find(p => p.kp === B.kp)!.count, 2, '連對 1 題 → 再 2 題')
  const pc = p2.plan.find(p => p.kp === C.kp)!
  assert.equal(pc.difficulty, 1, '全錯 → 維持最低難度')
  assert.ok(pc.variantsOf!.length > 0, '錯的題出變化題')

  play(p2.plan, { [B.kp]: [true, true], [C.kp]: [false, true, false] })
  prog = drillProgress(s)
  assert.equal(prog.find(p => p.kp === B.kp)!.status, 'passed')
  assert.equal(prog.find(p => p.kp === C.kp)!.status, 'stuck', '6 題對 1 題 → 停止刷題、改看講解')
  const p3 = planDrillRound(s, wrongBook)
  assert.deepEqual(p3, { done: 'all-passed' })

  // ── 今日成果報告 ──
  s.masteryAfter = { [kpKey(A)]: 62, [kpKey(B)]: 66, [kpKey(C)]: 30 }
  s.status = 'finished'
  const book = wrongBook.map(w => (w.question.id === 'wa1' ? { ...w, resolved: true } : w))
  const r = buildDayResult({
    date: '2026-10-18', sessions: [s], mastery, wrongBook: book, dailyGoal: 10, streak: 4, now,
    activity: [{ date: '2026-10-17', answered: 10, correct: 5, minutes: 10 }, { date: '2026-10-15', answered: 6, correct: 3, minutes: 5 }],
    exam: { label: '數學 七上第 1 次段考', before: 0.3, after: 0.36 },
  })
  assert.equal(r.totals.answered, 14)
  assert.equal(r.totals.correct, 8)
  assert.equal(r.goal.met, true)
  assert.equal(r.wrong.reviewed, 2, 'A、B 各重做 1 題原題')
  assert.equal(r.wrong.conquered, 1, '原題答對且已克服')
  assert.equal(r.wrong.added, 6, '特訓中新題答錯 → 新收進錯題本')
  assert.deepEqual(r.drill.passed.map(p => p.kp), [A.kp, B.kp])
  assert.deepEqual(r.drill.stuck.map(p => p.kp), [C.kp])
  assert.equal(r.compare.yesterday!.answered, 10)
  assert.equal(r.compare.avg7!.answered, 8)
  const rowA = r.skills.find(x => x.kp === A.kp)!
  assert.deepEqual([rowA.before, rowA.after, rowA.delta], [40, 62, 22])
  assert.ok(r.highlights.some(h => h.includes('達成每日目標')) && r.highlights.some(h => h.includes('特訓達標 2')) && r.highlights.some(h => h.includes('準備度 30% → 36%')), r.highlights.join('｜'))
  assert.ok(r.tomorrow[0].text.includes(C.kp) && r.tomorrow[0].href === '/wrong-book', '卡住的題型先看講解')
  const empty = buildDayResult({ date: '2026-10-10', sessions: [s], mastery, wrongBook: book, dailyGoal: 10, streak: 0, activity: [], now })
  assert.equal(empty.empty, true)
  console.log('✓ 弱項特訓：排序、原題重做、降難度、連續答對達標、原地打轉停止；今日成果報告：統計、比較、亮點、明日建議')
}

// ── 排行榜：近 7 天、遮罩名字、同分同名次、連續天數 ──
import { buildRanking, maskName, windowDates } from '../lib/leaderboard'
{
  assert.deepEqual([maskName('王小明'), maskName('林安'), maskName('歐陽小小明'), maskName('')], ['王○明', '林○', '歐○○明', '同學'])
  assert.deepEqual(windowDates('2026-03-02', 3), ['2026-03-02', '2026-03-01', '2026-02-28'])
  const fb = (date: string, min: number) => ({ date, blocks: [{ start: 0, end: min * 60000, subject: '數學', kind: 'focus' as const, plannedMin: min, distractions: 0, completed: true }] })
  const list = [
    { id: 'a', name: '王小明', activity: [{ date: '2026-03-10', answered: 30, correct: 20, minutes: 30 }, { date: '2026-03-01', answered: 999, correct: 0, minutes: 0 }], days: [fb('2026-03-09', 50)] },
    { id: 'b', name: '陳大文', activity: [{ date: '2026-03-10', answered: 30, correct: 30, minutes: 20 }, { date: '2026-03-09', answered: 5, correct: 5, minutes: 5 }, { date: '2026-03-08', answered: 5, correct: 5, minutes: 5 }], days: [] },
    { id: 'c', name: '李四', activity: [], days: [] },
  ]
  const byQ = buildRanking(list, 'c', '2026-03-10', 'answered')
  assert.deepEqual(byQ.map(r => [r.name, r.rank, r.answered]), [['陳○文', 1, 40], ['王○明', 2, 30], ['李四', 3, 0]], '7 天外不算；沒成績的只留自己')
  const byF = buildRanking(list, 'a', '2026-03-10', 'focus')
  assert.deepEqual(byF.map(r => [r.name, r.focus]), [['王小明', 50]])
  const byS = buildRanking(list, null, '2026-03-10', 'streak')
  assert.deepEqual(byS.map(r => [r.id, r.streak, r.rank]), [['b', 3, 1], ['a', 2, 2]], '練習或專注都算一天')
  console.log('✓ 排行榜：近 7 天、名字遮罩、同分、連續天數')
}

// ── 雲端同步：拆列、組回、三方合併 ──
import { diffLocal, hashOf, joinRows, reconcile, splitRows, type Meta, type Rows } from '../lib/sync-rows'
{
  const sess = (id: string, answers: number, createdAt = 1) => ({ id, createdAt, rounds: [{ answers: Array.from({ length: answers }, (_, i) => ({ questionId: `q${i}` })) }] })
  const store = {
    profile: { name: '小明', dailyGoal: 20 },
    sessions: [sess('a', 3, 1), sess('b', 5, 2)],
    mastery: { '數學|整數|加法': { score: 60 }, '數學|整數|減法': { score: 40 } },
    attempts: [{ qid: 'x', at: new Date('2026-09-30T10:00:00').getTime() }, { qid: 'y', at: new Date('2026-10-02T10:00:00').getTime() }],
    wrongbook: [{ question: { id: 'w1' }, lastWrongAt: 2 }, { question: { id: 'w2' }, lastWrongAt: 1 }],
    studydays: [{ date: '2026-10-02' }, { date: '2026-10-01' }],
  } as const
  for (const [k, v] of Object.entries(store)) {
    const rows = splitRows(k as never, v)
    const back = joinRows(k as never, rows)
    if (k === 'sessions' || k === 'profile' || k === 'mastery' || k === 'attempts') assert.deepEqual(back, v, `${k} 拆列後組回`)
  }
  assert.deepEqual(Object.keys(splitRows('attempts', store.attempts)).sort(), ['attempts/2026-09', 'attempts/2026-10'], '題庫作答每月一列')
  assert.deepEqual((joinRows('wrongbook', splitRows('wrongbook', store.wrongbook)) as { question: { id: string } }[]).map(w => w.question.id), ['w2', 'w1'])
  assert.equal(joinRows('exam', {}), null)

  const all = (o: Record<string, unknown>): Rows => Object.assign({}, ...Object.entries(o).map(([k, v]) => splitRows(k as never, v)))
  const metaOf = (r: Rows): Meta => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, hashOf(v)]))

  // 新裝置：本機空 → 全部用雲端，不上傳
  const remote = all(store)
  const fresh = reconcile({}, remote, {})
  assert.deepEqual(fresh.rows, remote)
  assert.equal(fresh.upload.length + fresh.remove.length, 0)

  // 已同步過：本機新練習一次、雲端（另一台）刪了 b、本機刪了錯題 w1
  const meta = metaOf(remote)
  const local = { ...remote, 'sessions/c': sess('c', 2, 3) } as Rows
  delete local['wrongbook/w1']
  const remote2 = { ...remote }
  delete remote2['sessions/b']
  const r = reconcile(local, remote2, meta)
  assert.ok('sessions/c' in r.rows && r.upload.includes('sessions/c'), '本機新的 → 上傳')
  assert.ok(!('sessions/b' in r.rows), '雲端刪掉的 → 本機也刪')
  assert.deepEqual(r.remove, ['wrongbook/w1'], '本機刪掉的 → 刪雲端')

  // 兩台同時改同一次練習：取作答較多的；題庫作答取聯集
  const both = reconcile(
    { 'sessions/a': sess('a', 6), 'attempts/2026-10': [{ qid: 'y', at: 1 }, { qid: 'z', at: 3 }] },
    { 'sessions/a': sess('a', 4), 'attempts/2026-10': [{ qid: 'y', at: 1 }, { qid: 'w', at: 2 }] },
    { 'sessions/a': hashOf(sess('a', 3)), 'attempts/2026-10': hashOf([{ qid: 'y', at: 1 }]) },
  )
  assert.equal((both.rows['sessions/a'] as { rounds: { answers: unknown[] }[] }).rounds[0].answers.length, 6)
  assert.deepEqual((both.rows['attempts/2026-10'] as { qid: string }[]).map(a => a.qid), ['y', 'w', 'z'])
  assert.deepEqual(both.upload.sort(), ['attempts/2026-10', 'sessions/a'])

  // 只有雲端改 → 用雲端、不上傳
  const onlyRemote = reconcile({ profile: { dailyGoal: 20 } }, { profile: { dailyGoal: 30 } }, { profile: hashOf({ dailyGoal: 20 }) })
  assert.deepEqual(onlyRemote.rows.profile, { dailyGoal: 30 })
  assert.equal(onlyRemote.upload.length, 0)

  // 本機寫入後只上傳有變的列
  const d = diffLocal('sessions', [sess('a', 3, 1), sess('b', 6, 2)], meta)
  assert.deepEqual(Object.keys(d.upload), ['sessions/b'], '作答一題只上傳那次練習')
  assert.deepEqual(diffLocal('sessions', [sess('a', 3, 1)], meta).remove, ['sessions/b'])
  console.log('✓ 雲端同步：拆列／組回、新裝置下載、新增上傳、雙向刪除、同時修改合併、只傳有變的列')
}

// ── ERP：程度檢測配題與批改、收費帳務、使用統計 ──
import { type TestQuestion, gradeTest, percentile, planTest, toPublic } from '../lib/placement'
import { type Invoice, type Payment, balanceOf, monthReport, monthlyInvoicesToCreate, statusAfter, toCSV } from '../lib/billing'
import { usageStats } from '../lib/erp-stats'
{
  // 配題：每單元至少 1 題、常考題型多、總數符合
  const slots = [
    { unit: '1-1', unitTitle: '正負數', type: 'T01', typeName: '數線', weight: 3, available: 50 },
    { unit: '1-1', unitTitle: '正負數', type: 'T02', typeName: '絕對值', weight: 1, available: 50 },
    { unit: '1-2', unitTitle: '加減', type: 'T01', typeName: '加法', weight: 0.2, available: 50 },
    { unit: '1-3', unitTitle: '乘除', type: 'T01', typeName: '乘法', weight: 2, available: 0 },
  ]
  const plan = planTest(slots, 6)
  assert.equal(plan.reduce((n, p) => n + p.count, 0), 6)
  assert.ok(plan.some(p => p.slot.unit === '1-2'), '冷門單元也至少 1 題')
  assert.ok(!plan.some(p => p.slot.unit === '1-3'), '沒有題目的題型不出')
  assert.ok(plan.find(p => p.slot.type === 'T01' && p.slot.unit === '1-1')!.count >= plan.find(p => p.slot.type === 'T02')!.count, '常考題型較多')
  // 兩個單元、10 題：常考單元多一些，但不會吃掉全部
  const many = (unit: string, w: number) => Array.from({ length: 6 }, (_, i) => ({ unit, unitTitle: unit, type: `T${i}`, typeName: `${unit}-${i}`, weight: w, available: 20 }))
  const split = planTest([...many('A', 2), ...many('B', 0.3)], 10)
  const perUnit = (u: string) => split.filter(p => p.slot.unit === u).reduce((n, p) => n + p.count, 0)
  assert.equal(perUnit('A') + perUnit('B'), 10)
  assert.ok(perUnit('A') > perUnit('B') && perUnit('B') >= 3, `單元配題 A=${perUnit('A')} B=${perUnit('B')}`)

  const q = (id: string, unit: string, type: string, d: 1 | 2 | 3, answer = 0): TestQuestion => ({ id, unit, unitTitle: unit, type, typeName: `題型${type}`, difficulty: d, stem: 's', options: ['a', 'b', 'c', 'd'], answer, cite: '' })
  const qs = [q('a', '1-1', 'T01', 1), q('b', '1-1', 'T01', 2), q('c', '1-1', 'T02', 3), q('d', '1-2', 'T01', 3)]
  assert.ok(!('answer' in toPublic(qs[0])), '給學生的題目沒有答案')
  const r = gradeTest(qs, { a: 0, b: 0, c: 1, d: null })
  assert.equal(r.correct, 2)
  assert.equal(r.answered, 3)
  assert.equal(r.score, Math.round((2.5 / 6.5) * 1000) / 10, '難度加權 (1+1.5)/(1+1.5+2+2)')
  assert.equal(r.level.code, 'D')
  assert.deepEqual(r.strengths, ['題型T01'])
  assert.deepEqual(r.weaknesses.sort(), ['題型T01', '題型T02'], '1-1 T02 與 1-2 T01 都全錯')
  assert.equal(gradeTest(qs, { a: 0, b: 0, c: 0, d: 0 }).level.code, 'A')
  assert.equal(percentile(80, [80]), null)
  assert.equal(percentile(90, [60, 70, 80, 90, 100]), 75)

  // 收費：開月費單、部分付款、逾期、月報
  const plans = [{ id: 'p1', name: '月費', price: 3000, cycle: 'monthly' as const, active: true }, { id: 'p2', name: '入會費', price: 500, cycle: 'once' as const, active: true }]
  const students = [{ id: 's1', plan_id: 'p1', disabled: false }, { id: 's2', plan_id: 'p1', disabled: true }, { id: 's3', plan_id: 'p2', disabled: false }, { id: 's4', plan_id: 'p1', disabled: false }]
  const existing: Invoice[] = [{ id: 'i0', student_id: 's4', plan_id: 'p1', title: '', period: '2026-10', amount: 3000, discount: 0, due_date: '2026-10-10', status: 'unpaid' }]
  const toCreate = monthlyInvoicesToCreate(students, plans, '2026-10', existing)
  assert.deepEqual(toCreate.map(i => i.student_id), ['s1'], '停用、一次性方案、已開過的不再開')
  const inv: Invoice = { ...toCreate[0], id: 'i1', status: 'unpaid', discount: 500 }
  const pays: Payment[] = [{ id: 'x', invoice_id: 'i1', student_id: 's1', amount: 1000, method: 'cash', paid_at: '2026-10-05' }]
  assert.equal(balanceOf(inv, pays), 1500)
  assert.equal(statusAfter(inv, pays), 'unpaid')
  assert.equal(statusAfter(inv, [...pays, { ...pays[0], id: 'y', amount: 1500 }]), 'paid')
  const rep = monthReport('2026-10', [inv, existing[0]], pays, [
    { id: 'l1', date: '2026-10-01', kind: 'expense', category: '房租', amount: 20000 },
    { id: 'l2', date: '2026-10-03', kind: 'income', category: '影印', amount: 300 },
    { id: 'l3', date: '2026-09-30', kind: 'expense', category: '水電', amount: 999 },
  ], '2026-10-19')
  assert.equal(rep.billed, 5500)
  assert.equal(rep.collected, 1000)
  assert.equal(rep.receivable, 4500)
  assert.equal(rep.expense, 20000)
  assert.equal(rep.net, 1000 + 300 - 20000)
  assert.equal(rep.overdue.length, 2)
  assert.equal(rep.overdue[0].days, 9)
  assert.ok(toCSV([['a,b', 1]]).startsWith('﻿"a,b",1'))

  // 使用統計
  const u = usageStats({
    students: [
      { id: 'a', user_id: 'ua', grade: '七年級', disabled: false, created_at: '2026-10-01T00:00:00Z' },
      { id: 'b', user_id: 'ub', grade: '八年級', disabled: false, created_at: '2026-09-01T00:00:00Z' },
      { id: 'c', user_id: 'uc', grade: null, disabled: true, created_at: '2026-09-01T00:00:00Z' },
    ],
    attendance: [
      { student_id: 'a', date: '2026-10-19', check_in_at: 'x', check_out_at: null },
      { student_id: 'b', date: '2026-10-19', check_in_at: 'x', check_out_at: 'y' },
      { student_id: 'b', date: '2026-09-01', check_in_at: 'x', check_out_at: 'y' },
    ],
    activity: [{ user_id: 'ua', value: [{ date: '2026-10-19', answered: 5 }] }, { user_id: 'ub', value: [{ date: '2026-10-01', answered: 3 }] }],
    today: '2026-10-19',
  })
  assert.deepEqual([u.total, u.enabled, u.inCenter, u.checkedInToday, u.practicedToday, u.active7, u.active30, u.newThisMonth], [3, 2, 1, 2, 1, 2, 2, 1])
  assert.equal(u.days.length, 14)
  assert.equal(u.days[13].attendance, 2)
  console.log('✓ ERP：檢測配題（每單元至少 1 題、依頻率）、難度加權批改、百分等級；月費開單、餘額、逾期、月報表；使用人數統計')
}

// ── 紙本練功卷：選題型、判分、診斷彙整、作答紀錄、頁碼條碼、前置對照、拍照校正 ──
{

  // 前置對照表：每個單元都在題庫裡、不會指向自己
  for (const b of ['7-1', '7-2', '8-1', '8-2', '9-1', '9-2']) {
    const f = `data/pool/數學-${b}.json`
    if (!fs.existsSync(f)) continue
    const units = (JSON.parse(fs.readFileSync(f, 'utf8')) as { units: { code: string }[] }).units.map(u => u.code)
    for (const [k, vs] of Object.entries(PREREQ)) {
      if (k.startsWith(b + ':')) assert.ok(units.includes(k.split(':')[1]), `前置表的單元不在題庫：${k}`)
      for (const v of vs) { assert.notEqual(v, k); if (v.startsWith(b + ':')) assert.ok(units.includes(v.split(':')[1]), `前置表的單元不在題庫：${v}`) }
    }
  }
  const pre = prereqUnits('8-1', '4-1')
  assert.ok(pre.some(u => u.book === '7-1' && u.unit === '3-2'), '一元二次（因式分解法）要追到一元一次方程式')

  const row = (unit: string, type: string, status: 'untouched' | 'learning' | 'mastered' | 'stale', gap: number, poolN = 5) =>
    ({ unit, unitTitle: '', type, name: type, desc: '', poolN, weight: 1, attempts: 0, correct: 0, distinctCorrect: 0, recent: [], lastAt: null, status, score: 0, need: 0, gap, reason: '' })
  const picked = W.pickConcepts([row('1-1', 'a', 'mastered', 0), row('1-1', 'b', 'learning', 0.5), row('1-2', 'OTHER', 'untouched', 1), row('1-2', 'c', 'untouched', 0.9), row('1-2', 'd', 'untouched', 1, 0)], 40)
  assert.deepEqual(picked.map(r => r.type), ['b', 'c'], '熟練的、其他題型、題庫沒題目的都不出')
  assert.deepEqual(W.pickConcepts([row('1-1', 'b', 'learning', 0.2), row('1-2', 'c', 'untouched', 0.9), row('1-3', 'e', 'untouched', 0.5)], 2).map(r => r.type), ['c', 'e'], '太多時留缺口大的、照單元順序')

  const item = (no: number, answer: number, section: 'core' | 'prereq' = 'core') => ({
    no, section, book: '8-1', unit: '4-1', unitTitle: '', type: `t${no}`, typeName: `題型${no}`, typeDesc: '', qid: `q${no}`, stem: '', options: ['1', '2', '3', '4'],
    cite: '', difficulty: 2 as const, answer, steps: W.defaultSteps(2),
  })
  const items = [item(1, 0), item(2, 1), item(3, 2)]
  assert.equal(W.judgeChoice(items[0], 0), 'correct')
  assert.equal(W.judgeChoice(items[0], 2), 'wrong')
  assert.equal(W.judgeChoice(items[0], null), 'blank')
  const hit = { book: '7-1', unit: '3-2', type: 'x', typeName: '解一元一次方程式／移項', why: '移項沒變號' }
  const res = (status: 'correct' | 'wrong' | 'blank', prereq = [] as typeof hit[]) => ({ status, chosen: null, steps: [], firstWrongStep: null, note: '', prereq, source: 'scan' as const, at: 1000 })
  const results = { 1: res('correct'), 2: res('wrong', [hit]), 3: res('wrong', [hit]) }
  assert.equal(W.statusOf(items, {}, false), 'draft')
  assert.equal(W.statusOf(items, {}, true), 'sent')
  assert.equal(W.statusOf(items, { 1: res('correct') }, true), 'grading')
  assert.equal(W.statusOf(items, results, true), 'graded')
  const diag = W.aggregateDiagnosis(items, results)
  assert.equal(diag.length, 1)
  assert.deepEqual([diag[0].count, diag[0].from], [2, [2, 3]])
  assert.deepEqual(W.aggregateDiagnosis(items, { 1: res('correct', [hit]) }), [], '答對的題不算前置缺口')
  const atts = W.toAttempts(items, { ...results, 3: res('blank') })
  assert.deepEqual(atts.map(a => [a.qid, a.correct, a.at]), [['q1', true, 1001], ['q2', false, 1002]], '空白不算作答；at＝閱卷時間＋題號')
  const s = W.summarize([...items, item(4, 0, 'prereq')], results)
  assert.deepEqual([s.total, s.graded, s.correct, s.wrong, s.prereqTotal], [4, 3, 1, 2, 1])
  assert.equal(W.publicItems(items, { 1: res('correct') })[1].answer, null, '沒閱卷的題目不給答案')
  for (let n = 1; n <= W.MAX_PAGES; n++) assert.equal(W.decodePage(W.encodePage(n)), n)
  assert.equal(W.decodePage([true, true, true, true, true, true, true, true]), null, '反碼不對要拒絕')

  // 拍照校正：畫一頁 → 透視變形（含轉 180°）→ 找定位方塊 → 校正 → 讀頁碼與劃記
  const K = 4, PW = W.PAGE_W * K, PH = W.PAGE_H * K
  const page = { w: PW, h: PH, d: new Float32Array(PW * PH).fill(0.93) }
  const box = (x: number, y: number, w: number, h: number, v: number) => { for (let yy = Math.round(y * K); yy < Math.round((y + h) * K); yy++) for (let xx = Math.round(x * K); xx < Math.round((x + w) * K); xx++) page.d[yy * PW + xx] = v }
  const disc = (cx: number, cy: number, r: number, v: number) => { for (let yy = Math.floor((cy - r) * K); yy <= Math.ceil((cy + r) * K); yy++) for (let xx = Math.floor((cx - r) * K); xx <= Math.ceil((cx + r) * K); xx++) if ((xx / K - cx) ** 2 + (yy / K - cy) ** 2 <= r * r) page.d[yy * PW + xx] = v }
  W.FID_CENTERS.forEach(([cx, cy], i) => { box(cx - W.FID_SIZE / 2, cy - W.FID_SIZE / 2, W.FID_SIZE, W.FID_SIZE, 0.05); if (i === 0) box(cx - W.FID_HOLE / 2, cy - W.FID_HOLE / 2, W.FID_HOLE, W.FID_HOLE, 0.93) })
  W.encodePage(7).forEach((b, i) => { if (b) box(W.CODE_X0 + i * W.CODE_STEP, W.CODE_Y - W.CODE_CELL / 2, W.CODE_CELL, W.CODE_CELL, 0.05) })
  const bubbles = [0, 1, 2, 3].map(i => ({ x: 60 + i * 9, y: 200 }))
  bubbles.forEach(b => { disc(b.x, b.y, W.BUBBLE_D / 2, 0.25); disc(b.x, b.y, W.BUBBLE_D / 2 - 0.3, 0.93) })
  disc(bubbles[1].x, bubbles[1].y, W.BUBBLE_D / 2 - 0.9, 0.2)
  for (const rot of [false, true]) {
    const IW = 1300, IH = 1800
    const photo = { w: IW, h: IH, d: new Float32Array(IW * IH).fill(0.55) }
    let dst: [number, number][] = [[180, 150], [1150, 220], [1090, 1650], [120, 1600]]
    if (rot) dst = [dst[2], dst[3], dst[0], dst[1]]
    const Hm = S.homography(dst, [[0, 0], [PW, 0], [PW, PH], [0, PH]])
    for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { const [u, v] = S.apply(Hm, x, y); if (u >= 0 && v >= 0 && u < PW && v < PH) photo.d[y * IW + x] = page.d[Math.floor(v) * PW + Math.floor(u)] }
    const small = S.downscale(photo, 900)
    const f = S.findFiducials(small.g)
    assert.ok(f, `找不到定位方塊（rot=${rot}）`)
    const warped = S.warpPage(photo, f!.map(([x, y]) => [x * small.scale, y * small.scale]), 5)
    assert.equal(S.readPageNo(warped, 5), 7, `頁碼（rot=${rot}）`)
    assert.equal(S.readBubble(warped, bubbles, W.BUBBLE_D, 5).chosen, 1, `劃記（rot=${rot}）`)
  }
  assert.equal(S.findFiducials({ w: 400, h: 600, d: new Float32Array(400 * 600).fill(0.9) }), null, '空白照片找不到定位方塊')
  // 圖解觀念卡：AI 給的資料不合理就丟掉圖解、只留文字
  assert.equal(cleanVisual({ type: 'numberline', min: 5, max: -5, points: [{ x: 1 }] }), undefined, '數線範圍顛倒')
  assert.deepEqual((cleanVisual({ type: 'numberline', min: -5, max: 5, points: [{ x: 9 }, { x: -3, label: 'A' }] }) as { points: unknown[] }).points, [{ x: -3, label: 'A', open: false }], '數線外的點丟掉')
  assert.equal(cleanVisual({ type: 'flow', steps: [{ expr: 'x=1' }] }), undefined, '流程至少兩步')
  assert.equal(cleanVisual({ type: 'area', cols: ['a', 'b'], rows: ['a'], cells: [['a^2']] }), undefined, '面積模型格數要對')
  assert.equal(cleanVisual({ type: 'figure', figure: { points: [{ x: 'a', y: 1 }] } }), undefined, '幾何圖座標要是數字')
  assert.equal(cleanVisual({ type: 'svg', code: '<script>' }), undefined, '不認得的種類丟掉')
  assert.equal(cleanCard({ title: 'x', points: [] }, '題型'), null, '沒有重點就不算觀念卡')
  const card = cleanCard({ points: ['重點一', 3], visual: { type: 'bars', items: [{ label: 'a', value: 1 }, { label: 'b', value: -2 }] } }, '平方根的意義與性質')
  assert.deepEqual([card?.title, card?.points, card?.visual], ['平方根的意義與性質', ['重點一'], undefined], '標題預設用題型、長條不能是負的')
  console.log('✓ 專屬教材：選題型、判分、診斷彙整、作答紀錄、頁碼條碼、前置對照、圖解觀念卡驗證；拍照校正（斜拍、轉 180°）讀頁碼與劃記')
}
