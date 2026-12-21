import { describe, expect, it } from 'vitest'
import { buildUserText, checkBox, checkEntries, hasItemMismatch, mismatchNotes, preferRetry, ResultSchema, SYSTEM_PROMPT, type Entry } from '../supabase/functions/extract-entries/extract'
import { fitImage, imageTokens, MAX_IMAGE_TOKENS, squareBox } from '../src/lib/image'
import { canSplit, issuerOf, last4Matches, matchMethod, matchMethodDetailed, modelLabel, productTitle, toDrafts } from '../src/lib/smart'
import type { Category, PaymentMethod, Transaction } from '../src/lib/types'

const entry = (p: Partial<Entry>): Entry => ({
  date: '2026-10-13', time: '18:42', merchant: '이마트24', amount: 12400, is_income: false, is_cancellation: false,
  card_last4: null, payment_hint: null, installment_months: null, category: null, items: [], platform: null, fuel: null, ...p,
})

describe('모델 출력 정리 (checkEntries)', () => {
  it('품목 합계를 검사하고, 할인 줄(음수)도 합계에 넣는다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ items: [
      { name: '우유', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 2, unit_price: 2800, amount: 5600, image_box: null },
      { name: '빵', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: null, amount: 7800, image_box: null },
      { name: '행사할인', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: null, amount: -1000, image_box: null },
    ] })] })
    expect(e.items_match).toBe(true)
    expect(e.type).toBe('expense')
    const [bad] = checkEntries({ note: null, entries: [entry({ items: [{ name: '우유', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: null, amount: 5600, image_box: null }] })] })
    expect(bad.items_match).toBe(false)
    expect(hasItemMismatch([e, bad])).toBe(true)
  })

  const line = (name: string, quantity: number, unit_price: number | null, amount: number, is_product = true) =>
    ({ name, is_product, pack_size: null, pack_unit: null, category: null, quantity, unit_price, amount, image_box: null })

  it('수량 옆 가격(합계)에 수량을 또 곱한 상품 줄은 결제 금액에 맞춰 되돌리고 알려 준다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '쿠팡', amount: 71800, items: [line('LED 4구 멀티탭', 2, 71800, 143600)] })] })
    expect(e.items[0]).toMatchObject({ quantity: 2, unit_price: 35900, amount: 71800 })
    expect(e.items_match).toBe(true)
    expect(e.price_fixes).toEqual(['LED 4구 멀티탭: 2개 금액을 143,600원에서 71,800원으로 고쳤어요(1개 35,900원). 결제 금액에 맞췄으니 화면과 다르면 고쳐 주세요.'])
    expect(hasItemMismatch([e])).toBe(false) // 고쳐지면 큰 모델로 다시 읽지 않는다
    const [d] = toDrafts([e], { today: '2026-10-15', methods: [], categories: [], existing: [], fallbackMethodId: null, fallbackScope: 'shared' })
    expect(d.amount).toBe(71800)
    expect(d.warnings).toContain(e.price_fixes![0])
  })

  it('배송비·할인이 섞인 주문에서도 틀린 줄만 고친다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 66910, items: [
      line('전동그라인더 메탈 그레이', 2, 28710, 57420),
      line('올스텐 접시 꽂이', 3, 12400, 37200),
      line('배송비', 1, null, 3000, false),
      line('쿠폰 할인', 1, null, -2000, false),
    ] })] })
    expect(e.items.map((it) => [it.unit_price, it.amount])).toEqual([[14355, 28710], [12400, 37200], [null, 3000], [null, -2000]])
    expect(e.items_match).toBe(true)
    expect(e.price_fixes).toHaveLength(1)
    // 상품이 둘이라 상품별로 나눠도 고친 금액이 그대로 내역 금액이 된다
    const ds = toDrafts([e], { today: '2026-10-15', methods: [], categories: [], existing: [], fallbackMethodId: null, fallbackScope: 'shared' })
    expect(ds.reduce((s, d) => s + d.amount, 0)).toBe(66910)
  })

  it('1개 가격만 줄 금액으로 넣었으면 수량을 곱한다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 10880, items: [line('노세범 미네랄 파우더', 2, 5440, 5440)] })] })
    expect(e.items[0]).toMatchObject({ unit_price: 5440, amount: 10880 })
    expect(e.items_match).toBe(true)
  })

  it('맞는 조합이 여럿이거나 없으면 고치지 않고 합계가 다르다고만 알린다', () => {
    const [two] = checkEntries({ note: null, entries: [entry({ amount: 30000, items: [line('A', 2, 20000, 20000), line('B', 2, 20000, 20000)] })] })
    expect(two.items.map((it) => it.amount)).toEqual([20000, 20000])
    expect(two.items_match).toBe(false)
    expect(two.price_fixes).toBeUndefined()
    const [off] = checkEntries({ note: null, entries: [entry({ amount: 50000, items: [line('C', 2, 30000, 60000)] })] })
    expect(off.items[0].amount).toBe(60000)
    expect(off.items_match).toBe(false)
  })

  it('합계가 맞는데 1개 가격이 줄 금액과 같으면 1개 가격만 다시 계산한다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 28710, items: [line('그라인더', 2, 28710, 28710)] })] })
    expect(e.items[0]).toMatchObject({ unit_price: 14355, amount: 28710 })
    expect(e.price_fixes).toBeUndefined()
  })

  it('할부 개월 수는 2~60개월만 받고, 할부 결제는 상품별로 나누지 않는다', () => {
    const out = checkEntries({ note: null, entries: [
      entry({ installment_months: 3, merchant: '하이마트', amount: 900000, items: [
        line('냉장고', 1, 800000, 800000), line('정수기 필터', 1, 100000, 100000),
      ] }),
      entry({ installment_months: 1 }), entry({ installment_months: 2.5 }), entry({ installment_months: 99 }),
    ] })
    expect(out.map((e) => e.installment_months)).toEqual([3, null, null, null])
    const ds = toDrafts([out[0]], { today: '2026-10-15', methods: [], categories: [], existing: [], fallbackMethodId: null, fallbackScope: 'shared' })
    expect(ds).toHaveLength(1)
    expect(ds[0]).toMatchObject({ amount: 900000, installment: 3, splitInstallment: true })
    expect(ds[0].items).toHaveLength(2)
  })

  it('형식이 틀린 날짜·시간·끝자리는 비우고, 0원은 버린다', () => {
    const out = checkEntries({ note: null, entries: [
      entry({ date: '10/13', time: '6시', card_last4: '***4', amount: 9900.4, is_income: true }),
      entry({ amount: 0 }),
    ] })
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ date: null, time: null, card_last4: null, amount: 9900, type: 'income', items_match: null })
  })

  it('붙여넣은 문자는 구분 태그 안에 넣고, 기준일과 분류 목록을 알려 준다', () => {
    const t = buildUserText({ kind: 'text', today: '2026-10-15', categories: ['식비', '카페'], text: '신한카드 12,400원' })
    expect(t).toContain('기준일(오늘): 2026-10-15')
    expect(t).toContain('분류 목록: 식비, 카페')
    expect(t).toMatch(/<pasted>\n신한카드 12,400원\n<\/pasted>/)
  })

  it('스키마가 모델 응답 JSON을 그대로 받아들인다', () => {
    // 나눠 찍은 사진을 잇는 칸(D-029)은 모델이 꼭 넣는다
    const parsed = ResultSchema.parse({ note: null, entries: [entry({ card_last4: '1234', category: '장보기', images: [1], continues_from_previous: false, continues_to_next: true })] })
    expect(parsed.entries[0]).toMatchObject({ card_last4: '1234', images: [1], continues_to_next: true })
    expect(() => ResultSchema.parse({ note: null, entries: [entry({})] })).toThrow()
  })
})

describe('쇼핑 캡처의 상품 사진 영역', () => {
  const sizes = [{ width: 1107, height: 2400 }, { width: 1107, height: 2400 }]

  it('이미지 안으로 맞추고, 번호가 없거나 너무 작거나 화면 절반보다 크면 버린다', () => {
    expect(checkBox({ image: 2, left: 40, top: 300, right: 260, bottom: 520 }, sizes)).toEqual({ image: 2, left: 40, top: 300, right: 260, bottom: 520 })
    expect(checkBox({ image: 1, left: 260, top: 520, right: -10, bottom: 300 }, sizes)).toEqual({ image: 1, left: 0, top: 300, right: 260, bottom: 520 })
    expect(checkBox({ image: 3, left: 0, top: 0, right: 100, bottom: 100 }, sizes)).toBeNull()
    expect(checkBox({ image: 1, left: 0, top: 0, right: 10, bottom: 10 }, sizes)).toBeNull()
    expect(checkBox({ image: 1, left: 0, top: 0, right: 1107, bottom: 2000 }, sizes)).toBeNull()
    expect(checkBox(null, sizes)).toBeNull()
  })

  it('품목의 사진 영역은 모델 출력 정리 때 함께 검사된다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '쿠팡', amount: 9800, items: [
      { name: '물티슈', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 2, unit_price: 4900, amount: 9800, image_box: { image: 1, left: 30, top: 400, right: 250, bottom: 620 } },
    ] })] }, sizes)
    expect(e.items[0].image_box).toEqual({ image: 1, left: 30, top: 400, right: 250, bottom: 620 })
    expect(checkEntries({ note: null, entries: [entry({ items: [
      { name: 'x', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: null, amount: 12400, image_box: { image: 1, left: 30, top: 400, right: 250, bottom: 620 } },
    ] })] })[0].items[0].image_box).toBeNull() // 이미지 크기를 모르면(문자 입력) 버린다
  })

  it('잘라 낼 영역을 정사각형으로 넓히되 이미지 밖으로 나가지 않는다', () => {
    const sq = squareBox({ left: 0, top: 100, right: 200, bottom: 160 }, 1107, 2400)
    expect(sq.right - sq.left).toBe(sq.bottom - sq.top)
    expect(sq.left).toBe(0)
    expect(sq.right - sq.left).toBe(216)
    const edge = squareBox({ left: 1000, top: 2300, right: 1107, bottom: 2400 }, 1107, 2400)
    expect(edge.right).toBeLessThanOrEqual(1107)
    expect(edge.bottom).toBeLessThanOrEqual(2400)
  })

  it('쇼핑 캡처 요청에는 이미지 크기와 사진 위치 안내가 들어간다', () => {
    const t = buildUserText({ kind: 'image', today: '2026-10-15', categories: ['생활용품'], images: sizes, shop: true })
    expect(t).toContain('이미지 1 크기: 1107×2400 픽셀')
    expect(t).toContain('image_box')
  })
})

const method = (p: Partial<PaymentMethod>): PaymentMethod => ({
  id: 'm', household_id: 'h', name: '카드', kind: 'card', last4: null, owner: 'husband', sort: 1, archived: false, ...p,
})

describe('결제수단·중복 판단', () => {
  const methods = [
    method({ id: 'shinhan', name: '신한 체크', last4: '1234', owner: 'husband' }),
    method({ id: 'hyundai', name: '현대카드', last4: '5678', owner: 'wife' }),
    method({ id: 'kakao', name: '카카오페이', kind: 'easypay', owner: 'shared' }),
  ]

  it('끝 4자리로 먼저 찾고, 없으면 카드사·간편결제 이름으로 찾는다', () => {
    expect(matchMethod({ card_last4: '5678', payment_hint: null }, methods)?.id).toBe('hyundai')
    expect(matchMethod({ card_last4: null, payment_hint: '카카오 페이' }, methods)?.id).toBe('kakao')
    expect(matchMethod({ card_last4: '9999', payment_hint: null }, methods)).toBeNull()
  })

  it('카드가 여러 장이어도: 가려진 끝자리, 카드사, 체크/신용으로 좁히고 애매하면 고르지 않는다', () => {
    const cards = [
      method({ id: 'sh-check', name: '신한 체크', last4: '1234' }),
      method({ id: 'sh-credit', name: '신한 신용', last4: '5678', owner: 'wife' }),
      method({ id: 'kb', name: 'KB국민카드', last4: '1294' }),
      method({ id: 'kbank', name: '케이뱅크 체크', last4: null }),
    ]
    expect(issuerOf('KB국민카드')).toBe('국민')
    expect(issuerOf('케이뱅크')).toBe('케이뱅크')
    expect(last4Matches('1*3*', '1234')).toBe(true)
    expect(last4Matches('1*3*', '1294')).toBe(false)
    // 1*?4는 신한 1234와 국민 1294 둘 다 맞지만 카드사가 신한이면 하나로 좁혀진다
    expect(matchMethod({ card_last4: '12*4', payment_hint: '신한카드' }, cards)?.id).toBe('sh-check')
    expect(matchMethodDetailed({ card_last4: '12*4', payment_hint: null }, cards)).toMatchObject({ method: null, reason: 'ambiguous' })
    // 끝자리 없이 카드사만: 신한이 두 장이면 체크/신용 글자로 고른다
    expect(matchMethod({ card_last4: null, payment_hint: '신한체크' }, cards)?.id).toBe('sh-check')
    expect(matchMethodDetailed({ card_last4: null, payment_hint: '신한카드' }, cards)).toMatchObject({ method: null, reason: 'ambiguous', issuer: '신한' })
    // 끝자리가 등록 안 된 다른 카드면 같은 카드사 한 장이라도 고르지 않는다
    expect(matchMethodDetailed({ card_last4: '9999', payment_hint: 'KB국민' }, cards)).toMatchObject({ method: null, reason: 'unknown_last4' })
    expect(matchMethod({ card_last4: null, payment_hint: 'kbank' }, cards)?.id).toBe('kbank')
  })

  it('초안: 이 가맹점에서 지난번에 고른 카드를 먼저 쓴다', () => {
    const [d] = toDrafts(checkEntries({ note: null, entries: [entry({ merchant: '쿠팡' })] }), {
      today: '2026-10-15', methods, categories: [], existing: [], fallbackMethodId: 'kakao', fallbackScope: 'shared',
      rememberedMethod: (m) => (m === '쿠팡' ? 'hyundai' : null),
    })
    expect(d.payment_method_id).toBe('hyundai')
  })

  it('초안: 분류·결제수단을 맞추고, 중복·취소·못 읽은 날짜를 알려 준다', () => {
    const categories: Category[] = [{ id: 'c1', household_id: 'h', type: 'expense', name: '장보기', sort: 1, archived: false }]
    const existing = [{ occurred_on: '2026-10-13', amount: 12400, type: 'expense', title: '이마트24' } as Transaction]
    const entries = checkEntries({ note: null, entries: [
      entry({ card_last4: '1234', category: '장보기' }),
      entry({ date: null, amount: 3000, card_last4: '9999' }),
      entry({ amount: 5000, is_cancellation: true }),
    ] })
    const [dup, noDate, cancel] = toDrafts(entries, {
      today: '2026-10-15', methods, categories, existing, fallbackMethodId: 'kakao', fallbackScope: 'shared',
    })
    expect(dup).toMatchObject({ include: false, category_id: 'c1', payment_method_id: 'shinhan' })
    expect(dup.warnings.join()).toContain('이미 있어요')
    expect(noDate).toMatchObject({ include: true, date: '2026-10-15', payment_method_id: null })
    expect(noDate.warnings.join()).toContain('끝자리 9999')
    expect(cancel).toMatchObject({ include: false, payment_method_id: 'kakao' })
    expect(cancel.warnings.join()).toContain('취소')
  })

  it('같은 날 같은 금액이어도 이름이 다르면 저장 대상으로 남기되, 비슷한 내역을 알린다', () => {
    const [draft] = toDrafts(checkEntries({ note: null, entries: [entry({ merchant: '이마트24' })] }), {
      today: '2026-10-15', methods, categories: [], fallbackMethodId: null, fallbackScope: 'shared',
      existing: [{ occurred_on: '2026-10-13', amount: 12400, type: 'expense', title: '다이소', merchant: '다이소' } as Transaction],
    })
    expect(draft.include).toBe(true)
    expect(draft.warnings).toEqual(['같은 날 같은 금액 내역이 있어요 (다이소). 같은 결제면 체크를 풀어 주세요.'])
  })

  it('이름을 읽지 못해도 같은 날 같은 금액 내역을 알린다', () => {
    const [draft] = toDrafts(checkEntries({ note: null, entries: [entry({ merchant: '' })] }), {
      today: '2026-10-15', methods, categories: [], fallbackMethodId: null, fallbackScope: 'shared',
      existing: [{ occurred_on: '2026-10-13', amount: 12400, type: 'expense', title: '다이소' } as Transaction],
    })
    expect(draft.include).toBe(true)
    expect(draft.warnings.join()).toContain('다이소')
  })

  it('두 시각을 다 알 때 10분 안쪽이면 알리고, 10분을 넘으면 다른 결제로 본다', () => {
    const ctx = { today: '2026-10-15', methods, categories: [], fallbackMethodId: null, fallbackScope: 'shared' as const }
    const entries = checkEntries({ note: null, entries: [entry({ merchant: '이마트24' })] }) // 18:42
    const row = (occurred_at: string) => ({ occurred_on: '2026-10-13', amount: 12400, type: 'expense', title: '이마트 24', merchant: '이마트 24', occurred_at }) as Transaction
    const [near] = toDrafts(entries, { ...ctx, existing: [row('18:52:00')] })
    expect(near.include).toBe(true)
    expect(near.warnings.join()).toContain('이마트 24')
    const [far] = toDrafts(entries, { ...ctx, existing: [row('18:53:00')] })
    expect(far).toMatchObject({ include: true, warnings: [] })
  })

  it('동일한 내역을 고르고 고정지출 예정분은 중복 검사에서 제외한다', () => {
    const existing = { occurred_on: '2026-10-13', amount: 12400, type: 'expense' } as Transaction
    const ctx = { today: '2026-10-15', methods, categories: [], fallbackMethodId: null, fallbackScope: 'shared' as const }
    const entries = checkEntries({ note: null, entries: [entry({ merchant: '이마트24' })] })
    const unrelated = { ...existing, title: '다이소', merchant: '다이소' }
    const same = { ...existing, title: '이마트 24', merchant: '이마트 24', occurred_at: '18:42:00' }
    const [duplicate] = toDrafts(entries, { ...ctx, existing: [unrelated, same] })
    expect(duplicate.include).toBe(false)
    expect(duplicate.warnings.join()).toContain('이마트 24')
    const [planned] = toDrafts(entries, { ...ctx, existing: [{ ...same, planned: { kind: 'fixed', round: null } }] })
    expect(planned).toMatchObject({ include: true, warnings: [] })
    const [differentTime] = toDrafts(entries, { ...ctx, existing: [{ ...same, occurred_at: '12:42:00' }] })
    expect(differentTime).toMatchObject({ include: true, warnings: [] })
  })
})

describe('사진 줄이기', () => {
  it('아이폰 사진(3024×4032)을 이미지 토큰 한도 안으로 줄인다', () => {
    const { w, h } = fitImage(3024, 4032)
    expect(imageTokens(w, h)).toBeLessThanOrEqual(MAX_IMAGE_TOKENS)
    expect(imageTokens(w, h)).toBeGreaterThan(MAX_IMAGE_TOKENS * 0.9)
    expect(Math.abs(w / h - 3024 / 4032)).toBeLessThan(0.01)
  })

  it('긴 영수증 캡처는 긴 변 한도를 지키고, 작은 사진은 키우지 않는다', () => {
    expect(Math.max(...Object.values(fitImage(1170, 9000)))).toBeLessThanOrEqual(2400)
    expect(fitImage(800, 600)).toEqual({ w: 800, h: 600 })
  })
})

describe('모델 이름 표시', () => {
  it('모델 id를 읽기 쉬운 이름으로', () => {
    expect(modelLabel('claude-haiku-5-5')).toBe('Claude Haiku 5.5')
    expect(modelLabel('claude-sonnet-5-5-20261001')).toBe('Claude Sonnet 5.5')
    expect(modelLabel('claude-sonnet-5-6')).toBe('Claude Sonnet 5.6')
    expect(modelLabel('claude-opus-5')).toBe('Claude Opus 5')
    expect(modelLabel('something-else')).toBe('something-else')
    expect(modelLabel(undefined)).toBeNull()
  })
})

describe('가게 이름 남기기 (D-032)', () => {
  const ctx = { today: '2026-10-15', methods: [], categories: [], existing: [], fallbackMethodId: null, fallbackScope: 'shared' as const }
  const line = (name: string, amount: number) => ({ name, is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: null, amount, image_box: null })

  it('상품별로 나눠도 모든 초안이 영수증의 가게 이름을 갖고, 한 내역으로 넣을 때도 같다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: ' 이마트 분당점 ', amount: 5960, items: [line('국산 콩나물 300g', 1980), line('깐마늘 200g', 3980)] })] })
    const split = toDrafts([e], ctx, () => true)
    expect(split.map((d) => [d.title, d.merchant])).toEqual([['국산 콩나물 300g', '이마트 분당점'], ['깐마늘 200g', '이마트 분당점']])
    const [one] = toDrafts([e], ctx)
    expect(one.merchant).toBe('이마트 분당점')
    const [none] = toDrafts(checkEntries({ note: null, entries: [entry({ merchant: '' })] }), ctx)
    expect(none.merchant).toBeNull()
  })
})

describe('영수증 상품별 할인 (D-051)', () => {
  // 모델이 준 상품 줄: 인쇄된 금액·1개 가격과 그 줄에 딸린 할인(discount, 0 또는 음수)
  const row = (name: string, quantity: number, unit_price: number | null, amount: number, discount: number, is_product = true) =>
    ({ name, is_product, pack_size: null, pack_unit: null, category: null, quantity, unit_price, amount, discount, image_box: null })
  const ctx = { today: '2026-11-03', methods: [], categories: [], existing: [], fallbackMethodId: null, fallbackScope: 'shared' as const }

  it('상품 줄에 딸린 할인을 그 상품 금액에 접고 1개 가격을 다시 계산한다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '이마트', amount: 19980, items: [
      row('파스퇴르 후레쉬우유', 2, 4180, 8360, -1360),
      row('계란 30구', 1, 12980, 12980, 0),
    ] })] })
    expect(e.items[0]).toMatchObject({ amount: 7000, unit_price: 3500, discount: -1360 })
    expect(e.items[1]).toMatchObject({ amount: 12980, unit_price: 12980, discount: 0 })
    expect(e.items_match).toBe(true)
    expect(e.price_fixes).toBeUndefined()
  })

  it('양수이거나 인쇄 금액보다 큰 할인은 0으로 두고, 상품이 아닌 줄의 할인도 무시한다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 10000, items: [
      row('가', 1, 6000, 6000, 500), // 양수
      row('나', 1, 3000, 3000, -3500), // 인쇄 금액보다 큼
      row('배송비', 1, null, 1000, -200, false), // 상품 아님
    ] })] })
    expect(e.items.map((it) => [it.amount, it.discount])).toEqual([[6000, 0], [3000, 0], [1000, 0]])
    expect(e.items_match).toBe(true)
  })

  it('1+1처럼 할인이 인쇄 금액과 같으면 0원 상품 줄로 남긴다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 3300, items: [
      row('스텔라 500ml 캔', 1, 3300, 3300, 0),
      row('스텔라 500ml 캔', 1, 3300, 3300, -3300),
    ] })] })
    expect(e.items.map((it) => it.amount)).toEqual([3300, 0])
    expect(e.items[1]).toMatchObject({ unit_price: 0, discount: -3300 })
    expect(e.items_match).toBe(true)
  })

  it('이마트 모양: 상품 줄 + 상품별 할인 + 영수증 전체 할인(포인트) 줄 = 결제 금액', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '이마트 죽전점', amount: 29460, items: [
      row('파스퇴르 후레쉬우유', 2, 4180, 8360, -1360),
      row('홍시 4-6입/팩', 2, 6780, 13560, -2000),
      row('애호박(개)', 1, 1350, 1350, 0),
      row('추황배 3~4입/봉', 1, 15980, 15980, -5980),
      row('S-Point 사용', 1, null, -450, 0, false),
    ] })] })
    expect(e.items.map((it) => it.amount)).toEqual([7000, 11560, 1350, 10000, -450])
    expect(e.items_match).toBe(true)
    // 상품별로 나눠도 할인은 그 상품에만 남고, 전체 할인(포인트)만 비율로 나뉜다
    const ds = toDrafts([e], ctx, () => true)
    expect(ds.map((d) => d.title)).toEqual(['파스퇴르 후레쉬우유', '홍시 4-6입/팩', '애호박(개)', '추황배 3~4입/봉'])
    expect(ds.reduce((s, d) => s + d.amount, 0)).toBe(29460)
    expect(ds[0].items[0]).toMatchObject({ amount: 7000, discount: -1360 })
    expect(ds[2].amount).toBeLessThan(1350) // 포인트 450원의 몫
  })

  it('옛 서버 응답(discount 칸 없음)도 그대로 받고 할인은 0이다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 5000, items: [
      { name: '대파', is_product: true, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: 5000, amount: 5000, image_box: null },
    ] })] })
    expect(e.items[0]).toMatchObject({ amount: 5000, discount: 0 })
    expect(ResultSchema.safeParse({ note: null, entries: [{ ...entry({}), items: [row('대파', 1, 5000, 5000, -500)], images: [1], continues_from_previous: false, continues_to_next: false }] }).success).toBe(true)
  })

  it('지시문이 상품별 할인·요약 줄 금지·이름 그대로 옮기기를 말한다', () => {
    expect(SYSTEM_PROMPT).toContain('discount')
    expect(SYSTEM_PROMPT).toMatch(/할인 합계|총 ?할인/)
    expect(SYSTEM_PROMPT).toContain('인쇄된 글자')
  })
})

describe('부가세 별도 영수증', () => {
  const row = (name: string, amount: number, is_product = true) =>
    ({ name, is_product, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: amount, amount, discount: 0, image_box: null })
  const ctx = { today: '2026-12-17', methods: [], categories: [], existing: [], fallbackMethodId: null, fallbackScope: 'shared' as const }

  it('품목(공급가) + 부가세 줄 = 결제 금액이면 합계가 맞고 다시 읽지 않는다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '식자재마트', amount: 33000, items: [
      row('돼지고기 앞다리', 20000), row('양파 1망', 10000), row('부가세', 3000, false),
    ] })] })
    expect(e.items.map((it) => it.name)).toEqual(['돼지고기 앞다리', '양파 1망', '부가세'])
    expect(e.items_match).toBe(true)
    expect(hasItemMismatch([e])).toBe(false)
  })

  it('부가세가 이미 든 영수증에 아래쪽 부가세 안내 줄이 품목으로 들어오면, 빼야 맞을 때만 뺀다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '이마트24', amount: 11000, items: [
      row('도시락', 6000), row('우유', 5000), row('부가세', 1000, false),
    ] })] })
    expect(e.items.map((it) => it.name)).toEqual(['도시락', '우유'])
    expect(e.items_match).toBe(true)
    // 빼도 안 맞으면 그대로 두고 합계가 다르다고 알린다
    const [k] = checkEntries({ note: null, entries: [entry({ amount: 12500, items: [row('도시락', 6000), row('우유', 5000), row('부가세', 1000, false)] })] })
    expect(k.items).toHaveLength(3)
    expect(k.items_match).toBe(false)
  })

  it('부가세 별도 영수증에서 소계를 결제 금액으로 잘못 읽었으면 부가세 줄을 빼지 않고 합계가 다르다고 알린다', () => {
    // 부가세 3,000원이 30,000원의 1/11(2,727원)보다 커서 부가세가 든 영수증의 안내 줄일 수 없다
    const [e] = checkEntries({ note: null, entries: [entry({ amount: 30000, items: [row('돼지고기 앞다리', 20000), row('양파 1망', 10000), row('부가세', 3000, false)] })] })
    expect(e.items).toHaveLength(3)
    expect(e.items_match).toBe(false)
    expect(hasItemMismatch([e])).toBe(true)
  })

  it('저장된 품목(is_product 없음)의 부가세 줄도 상품으로 보지 않는다', () => {
    const saved = [{ name: '돼지고기 앞다리', amount: 22000 }, { name: '부가세', amount: 3000 }]
    expect(productTitle(saved)).toBe('돼지고기 앞다리')
    expect(canSplit({ items: [...saved, { name: 'VAT', amount: 100 }] } as never)).toBe(false)
  })

  it('상품별로 나누면 부가세를 따로 한 건으로 만들지 않고 상품 금액 비율로 더한다', () => {
    const [e] = checkEntries({ note: null, entries: [entry({ merchant: '식자재마트', amount: 33000, items: [
      row('돼지고기 앞다리', 20000), row('양파 1망', 10000), row('부가세', 3000, false),
    ] })] })
    const ds = toDrafts([e], ctx, () => true)
    expect(ds.map((d) => [d.title, d.amount])).toEqual([['돼지고기 앞다리', 22000], ['양파 1망', 11000]])
    expect(ds[0].memo).toBe('부가세 2,000원 나눠 더함 (원래 20,000원)')
  })

  it('지시문이 부가세 별도 영수증과 부가세가 든 영수증의 안내 줄을 구분해 말한다', () => {
    expect(SYSTEM_PROMPT).toContain('공급가')
    expect(SYSTEM_PROMPT).toContain('과세물품가액')
    expect(SYSTEM_PROMPT).toMatch(/"부가세" 줄/)
  })
})

describe('합계가 안 맞을 때 다시 읽기', () => {
  const row = (name: string, amount: number, is_product = true) =>
    ({ name, is_product, pack_size: null, pack_unit: null, category: null, quantity: 1, unit_price: amount, amount, discount: 0, image_box: null })
  // 할인된 가격이 찍힌 상품 줄 + 합계 블록의 에누리(이미 빠진 할인의 안내)를 또 넣어 할인을 두 번 뺀 경우
  const doubled = entry({ merchant: '생활용품점', amount: 73350, items: [
    row('상품 A', 17910), row('상품 B', 17910), row('상품 C', 17910), row('상품 D', 8910), row('상품 E', 10710), row('에누리', -8150, false),
  ] })

  it('어긋난 거래마다 결제 금액·품목 합계·차이·상품이 아닌 줄을 알려 준다', () => {
    const entries = checkEntries({ note: null, entries: [doubled, entry({ amount: 12400 })] })
    expect(hasItemMismatch(entries)).toBe(true)
    expect(mismatchNotes(entries)).toEqual([
      '- 생활용품점: 결제 금액 73,350원, 품목 합계 65,200원(차이 -8,150원), 상품이 아닌 줄: 에누리 -8,150원',
    ])
  })

  it('상품 줄에 넣은 할인 합도 알려 주고, 잘린 조각은 뺀다', () => {
    const folded = entry({ merchant: '', amount: 26370, items: [{ ...row('상품 A', 8550), discount: -855 }, row('상품 B', 17820)] })
    const cut = { ...doubled, continues_to_next: true }
    expect(mismatchNotes(checkEntries({ note: null, entries: [folded, cut] }))).toEqual([
      '- 이름 없는 거래: 결제 금액 26,370원, 품목 합계 25,515원(차이 -855원), 상품 줄에 넣은 할인 합 -855원',
    ])
  })

  it('다시 읽기 요청에는 안내가 들어가고, 처음 읽기에는 없다', () => {
    const notes = mismatchNotes(checkEntries({ note: null, entries: [doubled] }))
    const again = buildUserText({ kind: 'image', today: '2026-12-18', categories: [], images: [{ width: 1000, height: 2000 }], recheck: notes })
    expect(again).toContain('다시 읽기')
    expect(again).toContain(notes[0])
    expect(again).toContain('지어내지 말고')
    expect(buildUserText({ kind: 'image', today: '2026-12-18', categories: [], images: [{ width: 1000, height: 2000 }] })).not.toContain('다시 읽기')
  })

  it('다시 읽은 결과는 어긋난 거래가 늘지 않을 때만 쓴다', () => {
    const bad = checkEntries({ note: null, entries: [doubled] })
    const good = checkEntries({ note: null, entries: [{ ...doubled, items: doubled.items.slice(0, 5) }] })
    expect(good[0].items_match).toBe(true)
    expect(preferRetry(bad, good)).toBe(good)
    expect(preferRetry(good, bad)).toBe(good)
    expect(preferRetry(bad, [])).toBe(bad)
  })

  it('프롬프트: 전체를 읽고 계산해 본 뒤 답하고, 할인은 한 번만 뺀다', () => {
    expect(SYSTEM_PROMPT).toContain('끝까지 읽습니다')
    expect(SYSTEM_PROMPT).toContain('직접 계산해 본 뒤')
    expect(SYSTEM_PROMPT).toContain('할인은 한 번만 뺍니다')
    expect(SYSTEM_PROMPT).toContain('"에누리"')
  })
})
