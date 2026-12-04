// @vitest-environment jsdom
// 내역 탭 고르기(D-027): 행·날짜 단위로 고르고, 두 번 눌러 화면에 보이는 고른 내역만 지운다.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ListView } from '../../src/components/ListView'
import * as api from '../../src/lib/api'
import { makeLookup } from '../../src/lib/lookup'
import { OTHER_PLATFORM } from '../../src/lib/platform'
import { plannedTxs } from '../../src/lib/recurring'
import type { Recurring, Transaction } from '../../src/lib/types'

afterEach(cleanup)
afterEach(() => vi.restoreAllMocks())

const ME = 'u1'
const lookup = makeLookup(ME, [], [], [{ id: 'food', household_id: 'h', type: 'expense', name: '장보기', sort: 1, archived: false }])
const tx = (id: string, occurred_on: string, title: string, amount: number, p: Partial<Transaction> = {}): Transaction => ({
  id, household_id: 'h', type: 'expense', occurred_on, amount, title, memo: null, category_id: 'food', payment_method_id: null,
  scope: 'shared', source: 'photo', created_by: ME, created_at: `${occurred_on}T12:00:00Z`, recurring_id: null, platform: null, ...p,
})
const CUR = [
  tx('a', '2026-10-25', '서울우유 1L', 2980), tx('b', '2026-10-25', '계란 30구', 8900), tx('c', '2026-10-25', '대파', 2480),
  tx('d', '2026-10-24', '점심 김밥', 4500, { scope: 'husband' }),
]

function setup() {
  const onDeleteMany = vi.fn(async (_ids: string[]) => {})
  const onEdit = vi.fn()
  const onPickingChange = vi.fn()
  render(<ListView cur={CUR} lookup={lookup} focus={null} onClearFocus={() => {}} onEdit={onEdit} onDeleteMany={onDeleteMany} onPickingChange={onPickingChange} />)
  return { onDeleteMany, onEdit, onPickingChange }
}

describe('내역 고르기', () => {
  it('고르기 중에는 행을 눌러도 수정이 열리지 않고 골라진다. 두 번 눌러야 지운다', async () => {
    const { onDeleteMany, onEdit, onPickingChange } = setup()
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))
    expect(onPickingChange).toHaveBeenLastCalledWith(true)
    fireEvent.click(screen.getByRole('checkbox', { name: /서울우유/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /대파/ }))
    expect(onEdit).not.toHaveBeenCalled()
    expect(screen.getByRole('region', { name: '고른 내역' }).textContent).toContain('2건 골랐어요, 지출 5,460원')
    fireEvent.click(screen.getByRole('button', { name: '2건 삭제' }))
    expect(onDeleteMany).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '한 번 더 누르면 2건 지워요' }))
    await vi.waitFor(() => expect(onDeleteMany).toHaveBeenCalledWith(['a', 'c']))
    await vi.waitFor(() => expect(onPickingChange).toHaveBeenLastCalledWith(false))
  })

  it('날짜를 누르면 그날 내역을 전부 고르고, 다시 누르면 푼다. 일부만 고르면 반쯤 찬 표시', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))
    const day = screen.getByRole('checkbox', { name: /25일/ }) as HTMLInputElement
    fireEvent.click(day)
    expect(screen.getByRole('button', { name: '3건 삭제' })).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox', { name: /계란/ }))
    expect(day.checked).toBe(false)
    expect(day.indeterminate).toBe(true)
    fireEvent.click(day)
    expect(day.checked).toBe(true)
    fireEvent.click(day)
    expect((screen.getByRole('button', { name: '삭제' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('찾기·사람 칩을 바꾸면 고른 것을 비워 안 보이는 내역은 지우지 않는다', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /25일/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /김밥/ }))
    expect(screen.getByRole('button', { name: '4건 삭제' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /남편/ }))
    expect(screen.getByRole('button', { name: '삭제' })).toBeTruthy()
  })

  it('고정지출 예정 행(D-030)은 쓴 돈에 들어가지만, 고르는 동안 숨고 날짜 전부 고르기에도 들어가지 않는다', async () => {
    const rent: Recurring = { id: 'rent', household_id: 'h', kind: 'fixed', type: 'expense', title: '월세', amount: 500000, day_of_month: 25,
      every_months: 1, category_id: null, payment_method_id: null, scope: 'shared', start_month: '2026-01-01', end_month: null, active: true,
      memo: null, installment_months: null }
    const cur = [...CUR, ...plannedTxs([rent], CUR, '2026-10', '2026-10-24')]
    const onDeleteMany = vi.fn(async (_ids: string[]) => {})
    const onEdit = vi.fn()
    render(<ListView cur={cur} lookup={lookup} focus={null} onClearFocus={() => {}} onEdit={onEdit} onDeleteMany={onDeleteMany} />)
    expect(document.querySelector('.month-sum span')?.textContent).toBe('쓴 돈 518,860원')
    fireEvent.click(screen.getByRole('button', { name: /월세.*예정/ }))
    expect(onEdit.mock.calls[0][0].planned).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))
    expect(screen.queryByText('월세')).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: /25일/ }))
    fireEvent.click(screen.getByRole('button', { name: '3건 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '한 번 더 누르면 3건 지워요' }))
    await vi.waitFor(() => expect(onDeleteMany).toHaveBeenCalledWith(['a', 'b', 'c']))
  })

  it('지우기가 실패하면 고른 것을 그대로 두고 이유를 보여 준다', async () => {
    const onDeleteMany = vi.fn(async () => { throw new Error('Failed to fetch') })
    render(<ListView cur={CUR} lookup={lookup} focus={null} onClearFocus={() => {}} onEdit={() => {}} onDeleteMany={onDeleteMany} />)
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /대파/ }))
    fireEvent.click(screen.getByRole('button', { name: '1건 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '한 번 더 누르면 1건 지워요' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', '인터넷 연결을 확인해 주세요.')
    expect(screen.getByRole('button', { name: '1건 삭제' })).toBeTruthy()
  })
})

describe('통계에서 넘어온 조건', () => {
  it('가게 이름 없는 결제 줄을 누르면 이름 없는 결제와 상품별로 나눈 영수증 줄만, 가게 줄은 그 가게만 보인다', () => {
    const split = tx('p', '2026-10-25', '홍시 (4~6입/팩)', 5000, { items: [{ id: 'i', name: '홍시 (4~6입/팩)', quantity: 1, unit_price: 5000, amount: 5000, pack_size: null, pack_unit: null, image_path: null, sort: 1 }] })
    const cur = [tx('n', '2026-10-25', '', 7000), split, tx('s', '2026-10-25', '벽제 설렁탕', 12000), tx('k', '2026-10-24', '쿠팡', 30000)]
    const props = { cur, lookup, onClearFocus: () => {}, onEdit: () => {}, onDeleteMany: async () => {} }
    const { rerender } = render(<ListView {...props} focus={{ kind: 'platform', name: OTHER_PLATFORM }} />)
    expect(document.querySelector('.month-sum span')?.textContent).toBe('쓴 돈 12,000원')
    rerender(<ListView {...props} focus={{ kind: 'merchant', name: '벽제 설렁탕' }} />)
    expect(document.querySelector('.month-sum span')?.textContent).toBe('쓴 돈 12,000원')
    rerender(<ListView {...props} focus={{ kind: 'merchant', name: '홍시 (4~6입/팩)' }} />)
    expect(document.querySelector('.month-sum span')?.textContent).toBe('쓴 돈 0원')
  })
})

describe('여러 달 내역 찾기', () => {
  const periodSearch = { householdId: 'h', today: '2026-02-06', version: 1 }
  const props = { cur: CUR, lookup, focus: null, onClearFocus: () => {}, onDeleteMany: async () => {} }

  it('검색어가 있을 때만 기간 내역을 읽고, 지난 해 품목을 찾아 수정할 수 있다', async () => {
    const item = { id: 'i', name: '서울우유 1L', quantity: 1, unit_price: 2980, amount: 2980, pack_size: null, pack_unit: null, image_path: null, sort: 1 }
    const older = tx('old', '2025-12-14', '동네마트', 2980, { items: [item] })
    const load = vi.spyOn(api, 'fetchRangeWithItems').mockResolvedValue([older])
    const onEdit = vi.fn()
    render(<ListView {...props} periodSearch={periodSearch} onEdit={onEdit} />)
    fireEvent.change(screen.getByRole('combobox', { name: '검색 기간' }), { target: { value: '3' } })
    expect(load).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '서울우유' } })
    fireEvent.click(await screen.findByRole('button', { name: /동네마트/ }))
    expect(load).toHaveBeenCalledExactlyOnceWith('h', '2025-12-01', '2026-02-06')
    expect(screen.getByRole('heading', { name: /2025년 12월 14일/ })).toBeTruthy()
    expect(onEdit).toHaveBeenCalledWith(older)
    fireEvent.change(screen.getByRole('combobox', { name: '검색 기간' }), { target: { value: 'month' } })
    expect(screen.queryByRole('button', { name: /동네마트/ })).toBeNull()
    expect(screen.getByRole('button', { name: /서울우유/ })).toBeTruthy()
  })

  it('조회 실패를 빈 결과와 구분하고 같은 기간을 다시 조회한다', async () => {
    const load = vi.spyOn(api, 'fetchRangeWithItems').mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValue([])
    render(<ListView {...props} periodSearch={periodSearch} onEdit={() => {}} />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '우유' } })
    fireEvent.change(screen.getByRole('combobox', { name: '검색 기간' }), { target: { value: '12' } })
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', '인터넷 연결을 확인해 주세요.')
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(await screen.findByText('조건에 맞는 내역이 없어요.')).toBeTruthy()
    expect(load.mock.calls).toEqual(Array(2).fill(['h', '2025-03-01', '2026-02-06']))
  })
})

describe('통계 지출 비율의 항목으로 거르기 (D-065 보충)', () => {
  it('항목(식비)으로 넘어오면 그 항목 분류의 지출만, 위에 "항목: 식비"', () => {
    const lk = makeLookup(ME, [], [], [
      { id: 'food', household_id: 'h', type: 'expense', name: '장보기', sort: 1, archived: false },
      { id: 'bus', household_id: 'h', type: 'expense', name: '교통', sort: 2, archived: false },
    ])
    const rows = [...CUR, tx('e', '2026-10-24', '지하철', 1500, { category_id: 'bus' }), tx('f', '2026-10-23', '이름 모를 결제', 3000, { category_id: null })]
    render(<ListView cur={rows} lookup={lk} focus={{ kind: 'group', key: 'food', name: '식비' }} onClearFocus={() => {}} onEdit={() => {}} onDeleteMany={async () => {}} />)
    expect(screen.getByText('항목: 식비')).toBeTruthy()
    expect(screen.getByText('서울우유 1L')).toBeTruthy()
    expect(screen.queryByText('지하철')).toBeNull()
    expect(screen.queryByText('이름 모를 결제')).toBeNull()
  })
})
