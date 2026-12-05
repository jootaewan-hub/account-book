// 통계 지출 비율(원형)·항목별 지출 흐름(D-065): 큰 항목 묶기, 세금·대출이자 빼고/넣고 두 보기, 날마다 쌓인 금액
import { describe, expect, it } from 'vitest'
import { dailyCumulative, groupDetail, groupOfCategory, SPEND_GROUPS, spendShare, TAX_LOAN_CATEGORIES } from '../src/lib/stats'
import type { Category, Transaction } from '../src/lib/types'

const NAMES = ['식비', '장보기', '생활용품', '교통', '차량·주유', '관리비', '대출이자', '세금·수수료', '보험', '구독', '저축', '교육']
const categories: Category[] = NAMES.map((name, i) => ({ id: `c${i}`, household_id: 'h', type: 'expense', name, sort: i, archived: false }) as Category)
const cid = (name: string) => categories.find((c) => c.name === name)!.id

let seq = 0
const tx = (cat: string | null, amount: number, day = 5, p: Partial<Transaction> = {}): Transaction => ({
  id: String(++seq), household_id: 'h', type: 'expense', occurred_on: `2026-12-${String(day).padStart(2, '0')}`, amount, title: '',
  memo: null, category_id: cat ? cid(cat) : null, payment_method_id: null, scope: 'shared', source: 'manual',
  created_by: 'u', created_at: '', recurring_id: null, platform: null, ...p,
})

describe('큰 항목 묶기', () => {
  it('분류 이름을 생활비·교통비 같은 큰 항목으로, 목록에 없는 분류와 분류 없음은 그 밖', () => {
    expect(groupOfCategory('장보기')).toBe('food')
    expect(groupOfCategory('생활용품')).toBe('living')
    expect(groupOfCategory('가전·전자')).toBe('appliance')
    expect(groupOfCategory('가구·인테리어')).toBe('appliance')
    expect(groupOfCategory('뷰티·화장품')).toBe('beauty')
    expect(groupOfCategory('미용')).toBe('beauty')
    expect(groupOfCategory('차량·주유')).toBe('transport')
    expect(groupOfCategory('통신')).toBe('housing')
    expect(groupOfCategory('대출이자')).toBe('taxloan')
    expect(groupOfCategory('세금·수수료')).toBe('taxloan')
    expect(groupOfCategory('저축')).toBe('other')
    expect(groupOfCategory('우리가 만든 분류')).toBe('other')
    expect(groupOfCategory(null)).toBe('other')
  })

  it('한 분류는 한 항목에만 있고, 빼는 분류는 대출이자·세금·수수료 둘', () => {
    const all = SPEND_GROUPS.flatMap((g) => g.cats)
    expect(new Set(all).size).toBe(all.length)
    expect([...TAX_LOAN_CATEGORIES].sort()).toEqual(['대출이자', '세금·수수료'])
  })
})

describe('지출 비율 두 보기', () => {
  const cur = [
    tx('장보기', 300000), tx('교통', 100000), tx('대출이자', 400000), tx('세금·수수료', 200000),
    { ...tx(null, 50000), type: 'income' as const }, // 수입은 넣지 않는다
  ]

  it('모두 포함: 분모는 세금·대출이자까지 넣은 합계', () => {
    const v = spendShare(cur, categories, false)
    expect(v.total).toBe(1_000_000)
    expect(v.rows.map((r) => [r.key, r.pct])).toEqual([['food', 30], ['transport', 10], ['taxloan', 60]])
  })

  it('빼고: 세금·대출이자를 분모에서도 빼서 나머지끼리 100%', () => {
    const v = spendShare(cur, categories, true)
    expect(v.total).toBe(400_000)
    expect(v.rows.map((r) => [r.key, r.pct])).toEqual([['food', 75], ['transport', 25]])
  })

  it('%는 합이 늘 100(큰 나머지부터 1씩)', () => {
    const v = spendShare([tx('식비', 1), tx('교통', 1), tx('보험', 1)], categories, false)
    expect(v.rows.reduce((s, r) => s + r.pct, 0)).toBe(100)
    expect(v.rows.map((r) => r.pct).sort()).toEqual([33, 33, 34])
  })

  it('환불은 뺀 금액으로, 고정지출 예정분은 넣는다(분류별 지출과 같은 기준)', () => {
    const refunded = tx('식비', 10000, 3, { refunds: [{ id: 'f', amount: 4000, requested_on: '2026-12-04', refunded_on: '2026-12-04' }] as Transaction['refunds'] })
    const planned = tx('관리비', 20000, 25, { planned: { kind: 'utility', round: null } })
    const v = spendShare([refunded, planned], categories, false)
    expect(v.rows.map((r) => [r.key, r.amount])).toEqual([['food', 6000], ['housing', 20000]])
  })

  it('가전·가구와 미용은 생활비와 따로 한 줄씩, 생활비 바로 뒤', () => {
    const named = [...categories, ...['가전·전자', '가구·인테리어', '뷰티·화장품'].map((name, i) => ({ id: `a${i}`, household_id: 'h', type: 'expense', name, sort: 20 + i, archived: false }) as Category)]
    const v = spendShare([tx('생활용품', 10000), { ...tx(null, 30000), category_id: 'a0' }, { ...tx(null, 60000), category_id: 'a1' }, { ...tx(null, 25000), category_id: 'a2' }, tx('교통', 100000)], named, false)
    expect(v.rows.map((r) => [r.key, r.name, r.amount])).toEqual([['living', '생활비', 10000], ['appliance', '가전·가구', 90000], ['beauty', '미용', 25000], ['transport', '교통비', 100000]])
  })

  it('지출이 없으면 합계 0, 줄 없음', () => {
    expect(spendShare([], categories, true)).toEqual({ total: 0, rows: [] })
  })
})

describe('날마다 쌓인 지출', () => {
  const txs = [tx('식비', 1000, 1), tx('장보기', 2000, 3), tx('교통', 500, 3), tx('대출이자', 9000, 2),
    tx('식비', 7000, 20, { planned: { kind: 'fixed', round: null } }), tx('식비', 300, 1, { occurred_on: '2026-11-30' })]

  it('고른 항목만 1일부터 그날까지 더한 값, 길이는 그 달 날 수. 예정분과 다른 달 내역은 넣지 않는다', () => {
    const food = dailyCumulative(txs, categories, '2026-12', 'food')
    expect(food).toHaveLength(31)
    expect(food.slice(0, 4)).toEqual([1000, 1000, 3000, 3000])
    expect(food.at(-1)).toBe(3000)
  })

  it('전체는 모든 항목, 세금·대출이자를 빼면 그만큼 낮다', () => {
    expect(dailyCumulative(txs, categories, '2026-12', 'all').slice(0, 3)).toEqual([1000, 10000, 12500])
    expect(dailyCumulative(txs, categories, '2026-12', 'all', true).slice(0, 3)).toEqual([1000, 1000, 3500])
  })
})

describe('항목 펼치기', () => {
  it('안에 든 분류는 큰 것부터, 내역은 큰 금액부터. 수입·다른 항목은 넣지 않는다', () => {
    const txs = [tx('식비', 5000, 2), tx('장보기', 30000, 3), tx('장보기', 12000, 4), tx('교통', 9999, 1), { ...tx('식비', 70000), type: 'income' as const }]
    const d = groupDetail(txs, categories, 'food')
    expect(d.cats.map((c) => [c.name, c.amount, c.count])).toEqual([['장보기', 42000, 2], ['식비', 5000, 1]])
    expect(d.txs.map((t) => t.amount)).toEqual([30000, 12000, 5000])
  })

  it('분류 없는 지출은 그 밖의 "분류 없음"으로', () => {
    const d = groupDetail([tx(null, 3000)], categories, 'other')
    expect(d.cats).toEqual([{ id: null, name: '분류 없음', amount: 3000, count: 1 }])
  })
})
