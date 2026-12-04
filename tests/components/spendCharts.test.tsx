// @vitest-environment jsdom
// 통계 지출 비율(원형)·항목별 지출 흐름(D-065) 화면
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it } from 'vitest'
import { SpendFlowCard, SpendShareCard, type SharePeriod } from '../../src/components/SpendCharts'
import type { Category, Transaction } from '../../src/lib/types'

afterEach(cleanup)

const categories = ['장보기', '교통', '대출이자', '세금·수수료'].map((name, i) => ({ id: `c${i}`, household_id: 'h', type: 'expense', name, sort: i, archived: false }) as Category)
let seq = 0
const tx = (cat: number, amount: number, date: string): Transaction => ({
  id: String(++seq), household_id: 'h', type: 'expense', occurred_on: date, amount, title: '', memo: null, category_id: `c${cat}`,
  payment_method_id: null, scope: 'shared', source: 'manual', created_by: 'u', created_at: '', recurring_id: null, platform: null,
})
const cur = [tx(0, 300000, '2026-12-01'), tx(1, 100000, '2026-12-02'), tx(2, 400000, '2026-12-03'), tx(3, 200000, '2026-12-03')]
const prev = [tx(0, 100000, '2026-11-01'), tx(1, 50000, '2026-11-02')]

const calls: string[] = []
function Share({ rows = cur, upto }: { rows?: Transaction[]; upto?: number }) {
  const [exclude, setExclude] = useState(false)
  const [period, setPeriod] = useState<SharePeriod>('today')
  return <SpendShareCard cur={rows} categories={categories} m={12} today="2026-12-04" upto={upto} period={period} onPeriod={setPeriod} exclude={exclude} onExclude={setExclude}
    onGroup={(key, name) => calls.push(`group:${key}:${name}`)} onCategory={(id, name) => calls.push(`cat:${id}:${name}`)} />
}

it('지출 비율: 모두 포함과 세금·대출이자 빼고를 바꾸면 %와 분모가 바뀐다', () => {
  render(<Share />)
  const list = () => screen.getByRole('list')
  expect(within(list()).getByText('세금·대출이자')).toBeTruthy()
  expect(within(list()).getByText('30%')).toBeTruthy()
  expect(screen.getByText(/세금·대출이자 600,000원\(60%\)까지 넣은 1,000,000원/)).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: '세금·대출이자 빼고' }))
  expect(within(list()).queryByText('세금·대출이자')).toBeNull()
  expect(within(list()).getByText('75%')).toBeTruthy()
  expect(within(list()).getByText('25%')).toBeTruthy()
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('합계 400,000원')
})

it('지출 비율: 항목을 누르면 안에 든 분류와 큰 지출이 펼쳐지고, 내역 탭으로 넘길 수 있다', async () => {
  calls.length = 0
  render(<Share />)
  const row = screen.getByRole('button', { name: /세금·대출이자\s*60%/ })
  expect(row.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(row)
  expect(row.getAttribute('aria-expanded')).toBe('true')
  const panel = document.getElementById('share-detail')!
  // 안에 든 분류: 대출이자 400,000원이 세금·수수료 200,000원보다 먼저
  const cats = within(panel).getAllByRole('button').filter((b) => b.className === 'share-cat')
  expect(cats.map((b) => b.textContent)).toEqual(['대출이자 1건400,000원', '세금·수수료 1건200,000원'])
  fireEvent.click(cats[1])
  fireEvent.click(within(panel).getByRole('button', { name: '세금·대출이자 내역 2건 모두 보기' }))
  expect(calls).toEqual(['cat:c3:세금·수수료', 'group:taxloan:세금·대출이자'])

  // 펼친 채 세금·대출이자를 빼고 보면 펼친 것이 닫힌다
  fireEvent.click(screen.getByRole('button', { name: '세금·대출이자 빼고' }))
  expect(document.getElementById('share-detail')).toBeNull()
  // 같은 줄을 다시 누르면 접히는 움직임(220ms) 뒤에 닫힌다. 접히는 동안 줄은 이미 닫힘으로 읽힌다
  const food = screen.getByRole('button', { name: /식비\s*75%/ })
  fireEvent.click(food)
  expect(document.getElementById('share-detail')).not.toBeNull()
  fireEvent.click(food)
  expect(food.getAttribute('aria-expanded')).toBe('false')
  expect(document.querySelector('.share-detail-wrap.closing')).not.toBeNull()
  await waitFor(() => expect(document.getElementById('share-detail')).toBeNull())
  // 접히는 중에 다시 누르면 다시 펼친다
  fireEvent.click(food)
  fireEvent.click(food)
  fireEvent.click(food)
  expect(food.getAttribute('aria-expanded')).toBe('true')
  expect(document.querySelector('.share-detail-wrap.closing')).toBeNull()
})

it('지출 비율: 빼고 보기에서도 빠진 조각은 길이 0으로 남아 보기를 바꿀 때 줄고 늘며 옮겨 간다', () => {
  render(<Share />)
  const slice = () => document.querySelector('.donut .g-taxloan')!
  expect(slice().getAttribute('stroke-dasharray')!.startsWith('0 ')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: '세금·대출이자 빼고' }))
  expect(slice().getAttribute('stroke-dasharray')!.startsWith('0 ')).toBe(true)
  // 원형이 12시부터 차례로 그려진다: 뒤 조각일수록 늦게 시작
  const delays = [...document.querySelectorAll<SVGElement>('.donut .slice')].map((c) => parseInt(c.style.getPropertyValue('--sd')))
  expect(delays).toEqual([...delays].sort((a, b) => a - b))
  expect(delays[0]).toBe(0)
})

it('항목별 지출 흐름: 이번 달 오늘까지와 지난달 같은 날까지를 견주고, 항목을 고르면 그 항목만', () => {
  render(<SpendFlowCard cur={cur} prev={prev} categories={categories} ym="2026-12" prevYm="2026-11" upto={4} exclude={false} />)
  expect(screen.getByText('오늘(4일)까지 전체 지출 1,000,000원. 11월 4일까지보다 850,000원 더 썼어요.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '교통비' }))
  expect(screen.getByText('오늘(4일)까지 교통비 100,000원. 11월 4일까지보다 50,000원 더 썼어요.')).toBeTruthy()
  // 쓴 적 없는 항목은 단추가 없다
  expect(screen.queryByRole('button', { name: '보험·의료' })).toBeNull()
})

it('항목별 지출 흐름: 전체에서 세금·대출이자를 빼면 그 말이 이름에 붙는다', () => {
  render(<SpendFlowCard cur={cur} prev={prev} categories={categories} ym="2026-12" prevYm="2026-11" upto={4} exclude />)
  expect(screen.getByText(/세금·대출이자 뺀 지출 400,000원/)).toBeTruthy()
})

it('지출 비율: 이번 달은 "12월 전체"(오늘 뒤 예정분까지)와 "오늘까지(1~4일)"를 고른다', () => {
  const rows = [...cur, { ...tx(0, 100000, '2026-12-20'), planned: { kind: 'fixed' as const, round: null } }, tx(1, 100000, '2026-12-10')]
  render(<Share rows={rows} upto={4} />)
  // 처음은 오늘까지: 12/10 내역과 12/20 예정분은 빠진다
  expect(screen.getByRole('button', { name: '오늘까지 (1~4일)' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('합계 1,000,000원')
  expect(screen.getByText(/12월 1~4일에 실제로 쓴 돈이에요/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '12월 전체' }))
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('합계 1,200,000원')
  expect(screen.getByText(/오늘 뒤에 나갈 고정지출 100,000원도 넣었어요/)).toBeTruthy()
})

it('지출 비율: 지난 달은 기간 단추 없이 달 전체', () => {
  render(<Share />)
  expect(screen.queryByRole('button', { name: /오늘까지/ })).toBeNull()
})

it('지출 비율: 오늘까지 쓴 돈이 없으면 그렇게 알린다(달 전체에는 예정분이 있어도)', () => {
  render(<Share rows={[{ ...tx(0, 50000, '2026-12-20'), planned: { kind: 'fixed' as const, round: null } }]} upto={4} />)
  expect(screen.getByText('12월 4일까지 쓴 돈이 아직 없어요')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '12월 전체' }))
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('합계 50,000원')
})
