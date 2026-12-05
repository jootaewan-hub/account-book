// 통계 화면 계산: 12개월 추이, 전월·전년 대비, 분류별·용도별 지출
import { NON_PURCHASE_CATEGORIES, storeOfTx } from './categorize'
import { addMonths, daysInMonth } from './dates'
import { OTHER_PLATFORM, platformOfTx } from './platform'
import { netAmount } from './refunds'
import type { Category, MonthTotal, Scope, Transaction } from './types'

export { OTHER_PLATFORM, platformOf } from './platform'

export interface MonthPoint {
  ym: string
  expense: number
  income: number
}

/** ym을 끝으로 하는 n개월 (빈 달은 0) */
export function monthSeries(totals: MonthTotal[], ym: string, n = 12): MonthPoint[] {
  const map = new Map<string, MonthPoint>()
  for (let i = n - 1; i >= 0; i--) {
    const k = addMonths(ym, -i)
    map.set(k, { ym: k, expense: 0, income: 0 })
  }
  for (const t of totals) {
    const p = map.get(t.month.slice(0, 7))
    if (p) p[t.type] += t.total
  }
  return [...map.values()]
}

export function totalOf(totals: MonthTotal[], ym: string, type: 'expense' | 'income'): number {
  return totals.filter((t) => t.month.startsWith(ym) && t.type === type).reduce((s, t) => s + t.total, 0)
}

/** 증감률(%). 비교 대상이 0이면 null */
export function pctChange(cur: number, base: number): number | null {
  if (!base) return null
  return Math.round(((cur - base) / base) * 1000) / 10
}

export interface CategoryRow {
  id: string | null
  name: string
  amount: number
  prev: number
  share: number // 0~1
}

/** 분류별 지출, 큰 것부터. 분류 없는 지출은 '분류 없음' */
export function categoryBreakdown(cur: Transaction[], prev: Transaction[], categories: Category[]): CategoryRow[] {
  const names = new Map(categories.map((c) => [c.id, c.name]))
  const sum = (txs: Transaction[]) => {
    const m = new Map<string | null, number>()
    for (const t of txs) if (t.type === 'expense') m.set(t.category_id, (m.get(t.category_id) ?? 0) + netAmount(t))
    return m
  }
  const a = sum(cur)
  const b = sum(prev)
  const total = [...a.values()].reduce((s, v) => s + v, 0)
  return [...a.entries()]
    .map(([id, amount]) => ({
      id, name: (id && names.get(id)) || '분류 없음', amount, prev: b.get(id) ?? 0, share: total ? amount / total : 0,
    }))
    .sort((x, y) => y.amount - x.amount)
}

/** 누구를 위한 지출인가별 합계 */
export function scopeSplit(cur: Transaction[]): Record<Scope, number> {
  const out: Record<Scope, number> = { shared: 0, husband: 0, wife: 0, child: 0 }
  for (const t of cur) if (t.type === 'expense') out[t.scope] += netAmount(t)
  return out
}

export interface PlatformRow {
  name: string
  /** platform: 쿠팡 같은 온라인 플랫폼, merchant: 플랫폼이 없는 매장 결제의 가게 이름, other: 가게 이름을 모르는 결제(storeOfTx) */
  kind: 'platform' | 'merchant' | 'other'
  amount: number
  count: number
  prev: number
}

/**
 * 구매처별 지출(옛 이름 어디서 샀나): 플랫폼별, 플랫폼이 없는 매장 결제는 가게 이름별. 한 번만 간 가게도 묶지 않고 따로 둔다(사용자 2026-10-26:
 * 묶으면 정확히 볼 수 없다). 상품명이 내역 이름인 줄(상품별로 나눠 저장한 영수증)은 가게가 아니므로 가게 이름을 모르는 결제와 함께
 * 마지막 한 줄로(사용자 2026-10-26: 품목이 가게처럼 보이면 안 된다). 반복 항목으로 들어온 것과 대출이자·관리비·보험·통신·주거·세금처럼
 * '산 것'이 아닌 분류는 뺀다
 */
export function platformBreakdown(cur: Transaction[], prev: Transaction[], categories: Category[] = []): PlatformRow[] {
  const skip = new Set(categories.filter((c) => NON_PURCHASE_CATEGORIES.has(c.name)).map((c) => c.id))
  const keyOf = (t: Transaction): Pick<PlatformRow, 'name' | 'kind'> | null => {
    if (t.type !== 'expense' || t.recurring_id || (t.category_id && skip.has(t.category_id))) return null
    const p = platformOfTx(t)
    if (p) return { name: p, kind: 'platform' }
    const m = storeOfTx(t)
    return m ? { name: m, kind: 'merchant' } : { name: OTHER_PLATFORM, kind: 'other' }
  }
  const sum = (txs: Transaction[]) => {
    const m = new Map<string, Pick<PlatformRow, 'name' | 'kind' | 'amount' | 'count'>>()
    for (const t of txs) {
      const k = keyOf(t)
      if (!k) continue
      const v = m.get(`${k.kind}\n${k.name}`) ?? { ...k, amount: 0, count: 0 }
      v.amount += netAmount(t); v.count++
      m.set(`${k.kind}\n${k.name}`, v)
    }
    return m
  }
  const a = sum(cur)
  const b = sum(prev)
  const rows = [...a].map(([k, v]): PlatformRow => ({ ...v, prev: b.get(k)?.amount ?? 0 }))
  // 금액 큰 순서, 같으면 많이 간 순서. 이름 없는 결제는 맨 뒤
  return rows.sort((x, y) => Number(x.kind === 'other') - Number(y.kind === 'other') || y.amount - x.amount || y.count - x.count)
}

/**
 * 지출 비율·항목별 흐름에서 쓰는 큰 항목(D-065, 가전·가구·미용은 보충 4). 가계부 분류 34개를 사람이 말하는 '생활비·교통비' 크기로 묶는다.
 * 순서는 화면 순서이자 색 순서다. 색은 항목에 붙고 순위에 붙지 않아서, 세금·대출이자를 빼도 다른 조각의 색이 그대로다.
 * 목록에 없는 분류(교육·자녀·선물·경조사·기타·저축, 직접 만든 분류)와 분류 없음은 '그 밖'.
 */
export const SPEND_GROUPS = [
  { key: 'food', name: '식비', cats: ['식비', '외식', '카페', '배달', '장보기'] },
  { key: 'living', name: '생활비', cats: ['주방용품', '욕실·청소', '세제·소모품', '수납·정리', '생활용품', '의류·잡화', '쇼핑'] },
  // 가전·가구는 한 번에 크게 나가 생활비 비율을 흔들어서 따로 본다(사용자 2026-12-05)
  { key: 'appliance', name: '가전·가구', cats: ['가전·전자', '가구·인테리어'] },
  // 미용도 생활비와 따로 본다(사용자 2026-12-05). 서비스 분류 '미용'(미용실·네일·피부미용 시술)과 물건 분류 '뷰티·화장품'
  { key: 'beauty', name: '미용', cats: ['미용', '뷰티·화장품'] },
  { key: 'transport', name: '교통비', cats: ['교통', '차량·주유'] },
  { key: 'housing', name: '주거·통신', cats: ['관리비', '월세·주거', '통신'] },
  { key: 'taxloan', name: '세금·대출이자', cats: ['대출이자', '세금·수수료'] },
  { key: 'care', name: '보험·의료', cats: ['보험', '의료', '건강·운동'] },
  { key: 'leisure', name: '구독·여가', cats: ['구독', '문화', '여행·숙박'] },
  { key: 'other', name: '그 밖', cats: [] },
] as const satisfies readonly { key: string; name: string; cats: readonly string[] }[]

export type SpendGroupKey = (typeof SPEND_GROUPS)[number]['key']

/** 지출 비율의 '빼고 보기'에서 빼는 분류: 세금과 대출이자 */
export const TAX_LOAN_CATEGORIES: ReadonlySet<string> = new Set(SPEND_GROUPS.find((g) => g.key === 'taxloan')!.cats)

const GROUP_OF_NAME = new Map<string, SpendGroupKey>(SPEND_GROUPS.flatMap((g) => g.cats.map((c) => [c, g.key] as const)))

/** 분류 이름의 큰 항목. 이름이 없거나(분류 없음) 목록에 없으면 '그 밖' */
export function groupOfCategory(name: string | null | undefined): SpendGroupKey {
  return (name && GROUP_OF_NAME.get(name)) || 'other'
}

/** 내역 하나의 큰 항목을 고르는 함수(분류 id → 이름 → 항목) */
export function groupResolver(categories: Category[]): (t: Transaction) => SpendGroupKey {
  const names = new Map(categories.map((c) => [c.id, c.name]))
  return (t) => groupOfCategory(t.category_id ? names.get(t.category_id) : null)
}

export interface ShareRow {
  key: SpendGroupKey
  name: string
  amount: number
  /** 정수 %. 줄의 합이 100이 되게 큰 나머지부터 1씩 더한다 */
  pct: number
}

export interface SpendShare {
  /** 이 보기의 지출 합계(비율의 분모) */
  total: number
  /** 금액이 있는 항목만, SPEND_GROUPS 순서 */
  rows: ShareRow[]
}

/**
 * 그 달 지출에서 큰 항목마다 차지하는 비율. excludeTaxLoan이면 세금·대출이자를 분모에서도 뺀다(두 보기는 분모가 다르다).
 * 환불은 뺀 금액(netAmount)으로, 고정지출 예정분(D-030)은 분류별 지출과 같이 넣는다
 */
export function spendShare(cur: Transaction[], categories: Category[], excludeTaxLoan: boolean): SpendShare {
  const groupOf = groupResolver(categories)
  const sums = new Map<SpendGroupKey, number>()
  for (const t of cur) {
    if (t.type !== 'expense') continue
    const g = groupOf(t)
    if (excludeTaxLoan && g === 'taxloan') continue
    sums.set(g, (sums.get(g) ?? 0) + netAmount(t))
  }
  const rows = SPEND_GROUPS.map((g) => ({ key: g.key, name: g.name, amount: sums.get(g.key) ?? 0 })).filter((r) => r.amount > 0)
  const total = rows.reduce((s, r) => s + r.amount, 0)
  return { total, rows: withPercents(rows, total) }
}

/** 큰 나머지 방식: 내림한 %를 먼저 주고, 모자란 만큼 나머지가 큰 줄부터 1씩 더해 합을 100으로 맞춘다 */
function withPercents<T extends { amount: number }>(rows: T[], total: number): (T & { pct: number })[] {
  if (!total) return rows.map((r) => ({ ...r, pct: 0 }))
  const raw = rows.map((r) => (r.amount / total) * 100)
  const out = rows.map((r, i) => ({ ...r, pct: Math.floor(raw[i]) }))
  let left = 100 - out.reduce((s, r) => s + r.pct, 0)
  const order = raw.map((v, i) => ({ i, rem: v - Math.floor(v) })).sort((a, b) => b.rem - a.rem || rows[b.i].amount - rows[a.i].amount)
  for (const { i } of order) {
    if (left <= 0) break
    out[i].pct++
    left--
  }
  return out
}

/**
 * 날마다 쌓인 지출(1일부터 그날까지 합). 길이는 그 달 날 수, 값[d-1]이 d일까지의 합.
 * group이 'all'이면 모든 항목(excludeTaxLoan이면 세금·대출이자 빼고). 고정지출 예정분은 아직 나가지 않은 돈이라 넣지 않는다
 */
export function dailyCumulative(txs: Transaction[], categories: Category[], ym: string, group: SpendGroupKey | 'all', excludeTaxLoan = false): number[] {
  const groupOf = groupResolver(categories)
  const days = daysInMonth(ym)
  const perDay = new Array<number>(days).fill(0)
  for (const t of txs) {
    if (t.type !== 'expense' || t.planned || !t.occurred_on.startsWith(ym)) continue
    const g = groupOf(t)
    if (group === 'all' ? excludeTaxLoan && g === 'taxloan' : g !== group) continue
    perDay[Number(t.occurred_on.slice(8, 10)) - 1] += netAmount(t)
  }
  let run = 0
  return perDay.map((v) => (run += v))
}

export interface GroupDetail {
  /** 그 항목 안의 분류별 합계, 큰 것부터. 분류 없음은 id null */
  cats: { id: string | null; name: string; amount: number; count: number }[]
  /** 그 항목의 지출, 큰 것부터(같으면 최근 것부터) */
  txs: Transaction[]
}

/** 지출 비율에서 한 항목을 펼칠 때 보이는 것(D-065 보충): 안에 든 분류와 내역. 금액은 환불을 뺀 값, 예정분도 넣는다(비율과 같은 기준) */
export function groupDetail(cur: Transaction[], categories: Category[], key: SpendGroupKey): GroupDetail {
  const groupOf = groupResolver(categories)
  const names = new Map(categories.map((c) => [c.id, c.name]))
  const txs = cur.filter((t) => t.type === 'expense' && groupOf(t) === key && netAmount(t) > 0)
  const byCat = new Map<string | null, GroupDetail['cats'][number]>()
  for (const t of txs) {
    const id = t.category_id && names.has(t.category_id) ? t.category_id : null
    const row = byCat.get(id) ?? { id, name: (id && names.get(id)) || '분류 없음', amount: 0, count: 0 }
    row.amount += netAmount(t); row.count++
    byCat.set(id, row)
  }
  return {
    cats: [...byCat.values()].sort((a, b) => b.amount - a.amount),
    txs: txs.sort((a, b) => netAmount(b) - netAmount(a) || b.occurred_on.localeCompare(a.occurred_on)),
  }
}
