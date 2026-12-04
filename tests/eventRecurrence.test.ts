import { describe, expect, it } from 'vitest'
import { expandEvents, rangeLanes } from '../src/lib/events'
import type { CalEvent } from '../src/lib/types'

const series: CalEvent = {
  id: 'event', household_id: 'home', date: '2026-11-06', time: '19:00', title: '운동', memo: null,
  place: null, address: null, lat: null, lng: null, scope: 'shared', repeat_weeks: 2,
}

describe('일정 반복 회차', () => {
  it('격주 일정을 과거 시작일에서 계산하고 건너뛴 회차와 종료일 뒤를 뺀다', () => {
    const rows = expandEvents([{ ...series, repeat_until: '2027-01-15', skipped_on: ['2026-12-18'] }], '2026-12-01', '2027-02-01')
    expect(rows.map((row) => [row.id, row.date, row.series_start])).toEqual([
      ['event', '2026-12-04', '2026-11-06'],
      ['event', '2027-01-01', '2026-11-06'],
      ['event', '2027-01-15', '2026-11-06'],
    ])
  })

  it('여러 날 일정은 시작 날이 조회 시작 전이어도 그대로 남는다', () => {
    const event = { ...series, repeat_weeks: null, end_on: '2026-12-02' }
    expect(expandEvents([event], '2026-12-01', '2026-12-30')).toEqual([event])
  })
})

describe('달력 기간 일정의 줄 (D-066)', () => {
  const ev = (id: string, date: string, end_on: string | null) => ({ id, date, end_on })
  it('먼저 시작한 것부터 가장 위 빈 줄에, 겹치지 않으면 같은 줄을 다시 쓴다. 하루 일정은 줄이 없다', () => {
    const lanes = rangeLanes([ev('a', '2026-12-02', '2026-12-05'), ev('b', '2026-12-04', '2026-12-08'), ev('c', '2026-12-06', '2026-12-07'), ev('one', '2026-12-03', null)], '2026-11-29', '2026-12-05')
    expect(Object.fromEntries(lanes)).toEqual({ a: 0, b: 1 })
    const next = rangeLanes([ev('a', '2026-12-02', '2026-12-05'), ev('b', '2026-12-04', '2026-12-08'), ev('c', '2026-12-06', '2026-12-07')], '2026-12-06', '2026-12-12')
    // 다음 주: a는 끝났고, 이어지는 b가 먼저 시작했으니 맨 위, c는 그 아래
    expect(Object.fromEntries(next)).toEqual({ b: 0, c: 1 })
  })
  it('같은 날 시작하면 긴 것이 위', () => {
    const lanes = rangeLanes([ev('short', '2026-12-07', '2026-12-08'), ev('long', '2026-12-07', '2026-12-11')], '2026-12-06', '2026-12-12')
    expect(Object.fromEntries(lanes)).toEqual({ long: 0, short: 1 })
  })
})
