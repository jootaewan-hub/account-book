// 화면 캡처용 가짜 Supabase 응답(로그인한 가계부 셸). 숫자와 이름은 캡처 확인용 예시이며 실제 데이터가 아니다.
// screenshots.mjs가 Supabase로 가는 요청을 모두 가로채 이 값으로 답한다. 실제 서버로는 아무 요청도 나가지 않는다.

import { readFileSync } from 'node:fs'

const HH = '00000000-0000-4000-8000-0000000000aa'
export const ME = '00000000-0000-4000-8000-00000000000a'
const YOU = '00000000-0000-4000-8000-00000000000b'

const kst = new Date(Date.now() + 9 * 3600_000)
const ym = kst.toISOString().slice(0, 7)
const day = (d) => `${ym}-${String(Math.min(d, Number(kst.toISOString().slice(8, 10)))).padStart(2, '0')}`
const ago = (min) => new Date(Date.now() - min * 60_000).toISOString()
const prevYm = (() => { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}` })()
/** n일 전 날짜(한국 시간). 영수증 비교·주유 추이처럼 '며칠 전'이 뜻을 갖는 장면에 쓴다 */
const daysAgo = (n) => new Date(kst.getTime() - n * 86_400_000).toISOString().slice(0, 10)

const EXPENSE = ['식비', '외식', '카페', '배달', '장보기', '생활용품', '가전·전자', '뷰티·화장품', '미용', '교통', '차량·주유', '통신', '관리비', '대출이자', '세금·수수료', '보험', '구독', '의료', '문화', '기타']
const categories = [
  // '문화'는 숨긴 분류(설정의 분류 칩이 숨김으로 보이는지 캡처로 본다)
  ...EXPENSE.map((name, i) => ({ id: `c${i}`, household_id: HH, type: 'expense', name, sort: i + 1, archived: name === '문화' })),
  ...['월급', '부수입', '기타'].map((name, i) => ({ id: `i${i}`, household_id: HH, type: 'income', name, sort: i + 1, archived: false })),
]
const cat = (name, type = 'expense') => categories.find((c) => c.name === name && c.type === type).id

/** 주유 기록(통계 주유 묶음·영수증 확인 화면의 지난 주유 비교). 날짜는 오늘 기준 며칠 전 */
const FUEL = [
  { id: 't20', occurred_on: daysAgo(3), amount: 58150, title: 'GS칼텍스 분당주유소', liters: 35.2, price_per_liter: 1652, fuel_type: '휘발유' },
  { id: 't21', occurred_on: daysAgo(19), amount: 48870, title: 'SK에너지 야탑주유소', liters: 30, price_per_liter: 1629, fuel_type: '휘발유' },
  { id: 't22', occurred_on: daysAgo(46), amount: 46740, title: 'GS칼텍스 분당주유소', liters: 28.5, price_per_liter: 1640, fuel_type: '휘발유' },
]

const tx = (id, d, amount, title, category, extra = {}) => ({
  id, household_id: HH, type: 'expense', occurred_on: day(d), amount, title, memo: null, category_id: cat(category),
  payment_method_id: null, scope: 'shared', source: 'manual', created_by: ME, created_at: ago(60), recurring_id: null,
  recurring_month: null, platform: null, save_batch: null, transaction_items: [], ...extra,
})

const transactions = [
  { ...tx('t0', 1, 3200000, '월급', '기타'), type: 'income', category_id: cat('월급', 'income') },
  tx('t1', 2, 48200, '이마트', '장보기'),
  tx('t2', 3, 12900, '비비고 왕교자 1.05kg', '장보기', { platform: '쿠팡', source: 'photo' }),
  tx('t3', 5, 6500, '스타벅스', '카페', { scope: 'wife', created_by: YOU }),
  tx('t4', 8, 32000, '동네 고깃집', '외식'),
  // 고정 탭 항목이 내는 날에 자동으로 들어온 이번 달 분(generate_recurring). 고정 탭 이번 달에 '기록됨'으로 보인다
  tx('t5', 5, 17000, '넷플릭스', '구독', { source: 'recurring', recurring_id: 'r1', recurring_month: `${ym}-01` }),
  tx('t9', 10, 120000, '자동차 취득세 할부', '기타', { category_id: null, source: 'recurring', recurring_id: 'r2', recurring_month: `${ym}-01` }),
  tx('t10', 15, 100000, '냉장고', '기타', { category_id: null, memo: '할부 3/6회', source: 'recurring', recurring_id: 'r4', recurring_month: `${ym}-01` }),
  tx('t6', 14, 23800, '배달의민족', '배달'),
  tx('t7', 18, 9800, '휴지 30롤', '생활용품', { platform: '쿠팡' }),
  // 통계 지출 비율의 두 보기(D-065): 세금·대출이자를 넣고 빼면 비율이 달라 보이게
  tx('t11', 2, 412000, '주택담보대출 이자', '대출이자'),
  tx('t12', 3, 96000, '자동차세', '세금·수수료'),
  tx('t13', 2, 189000, '무선청소기', '가전·전자', { platform: '쿠팡' }), // 지출 비율의 '가전·가구'(D-065 보충 4)
  tx('t14', 4, 35000, '동네 미용실', '미용'), // 지출 비율의 '미용'
  // 항목별 지출 흐름(D-065)이 견줄 지난달 내역: 날마다 조금씩 쌓인다
  ...[[1, 52000, '이마트', '장보기'], [2, 18000, '동네 분식', '식비'], [3, 400000, '주택담보대출 이자', '대출이자'], [4, 31000, '홈플러스', '장보기'],
    [6, 12500, '지하철·버스', '교통'], [9, 64000, '쿠팡', '생활용품'], [12, 45000, '외식', '외식'], [15, 52000, 'SK에너지', '차량·주유'],
    [18, 38000, '이마트', '장보기'], [22, 59000, '통신요금', '통신'], [25, 27000, '배달의민족', '배달'], [28, 41000, '롯데마트', '장보기']]
    .map(([d, amount, title, c], k) => tx(`tp${k}`, 1, amount, title, c, { occurred_on: `${prevYm}-${String(d).padStart(2, '0')}` })),
  // 고지서로 넣은 지난달 분 관리비: 고정 탭의 '아파트 관리비'(r3) 이번 달 분으로 연결돼 '지난번 금액'과 합계에 보인다
  tx('t8', 26, 167860, `관리비 (${Number(prevYm.slice(5))}월분)`, '관리비',
    { recurring_id: 'r3', recurring_month: `${ym}-01`, source: 'photo', memo: `관리비 고지서 ${Number(prevYm.slice(5))}월분` }),
  // 주유 세 번(통계 주유 묶음·내역 행의 '휘발유 35.2L, 1,652원/L'). 숫자는 캡처 확인용 예시
  ...FUEL.map((f) => tx(f.id, 1, f.amount, f.title, '차량·주유', { occurred_on: f.occurred_on, source: 'photo', fuel_fills: { liters: f.liters, price_per_liter: f.price_per_liter, fuel_type: f.fuel_type } })),
  // 지난 장보기 두 번(영수증 확인 화면의 '이번 장보기 살펴보기'): 우유는 그때 더 쌌고, 두부는 이틀 전에도 샀다(이레 전과 이틀 전 → 간격 5일의 절반 3일 안)
  tx('t30', 1, 19080, '이마트 분당점', '장보기', { occurred_on: daysAgo(7), source: 'photo', transaction_items: [
    { id: 'i30a', name: '서울우유 900ml', quantity: 2, unit_price: 2400, amount: 4800, pack_size: 900, pack_unit: 'ml', image_path: null, sort: 1 },
    { id: 'i30b', name: '국산 대파 1단', quantity: 1, unit_price: 3500, amount: 3500, pack_size: null, pack_unit: null, image_path: null, sort: 2 },
    { id: 'i30c', name: '계란 30구', quantity: 1, unit_price: 7980, amount: 7980, pack_size: 30, pack_unit: '구', image_path: null, sort: 3 },
    { id: 'i30d', name: '부침두부 300g', quantity: 1, unit_price: 2800, amount: 2800, pack_size: 300, pack_unit: 'g', image_path: null, sort: 4 },
  ] }),
  // 상품별로 나눠 저장한 매장 영수증(가게 이름 없이 상품명이 내역 이름): 통계 어디서 샀나에서 '가게 이름 없는 결제'로 모인다(D-031 보충)
  ...[['t32', '국산 콩나물 300g', 1980], ['t33', '깐마늘 200g', 3480]].map(([id, name, amount], k) => tx(id, 1, amount, name, '장보기', {
    occurred_on: daysAgo(4), source: 'photo', save_batch: 'b-split', transaction_items: [
      { id: `${id}i`, name, quantity: 1, unit_price: amount, amount, pack_size: null, pack_unit: null, image_path: null, sort: k + 1 }] })),
  // 가게 이름 칸(D-032) 뒤에 상품별로 나눠 저장한 영수증: 내역 줄에 가게 이름이 붙고 어디서 샀나에서 홈플러스로 모인다
  ...[['t34', '친환경 애호박', 1990], ['t35', '무항생제 계란 15구', 6980]].map(([id, name, amount], k) => tx(id, 1, amount, name, '장보기', {
    occurred_on: daysAgo(9), source: 'photo', merchant: '홈플러스 야탑점', save_batch: 'b-split2', transaction_items: [
      { id: `${id}i`, name, quantity: 1, unit_price: amount, amount, pack_size: null, pack_unit: null, image_path: null, sort: k + 1 }] })),
  tx('t31', 1, 2800, '이마트 분당점', '장보기', { occurred_on: daysAgo(2), source: 'photo', transaction_items: [
    { id: 'i31a', name: '부침두부 300g', quantity: 1, unit_price: 2800, amount: 2800, pack_size: 300, pack_unit: 'g', image_path: null, sort: 1 },
  ] }),
  // 영수증 사진을 남긴 내역(D-053): 수정 시트에 '영수증 사진' 칸(썸네일·다시 읽기·사진 지우기). 다섯째 줄은 잘못 읽힌 이름(쭈꾸미)이고 금액 16,000원은
  // 가짜 다시 읽기 응답(RECEIPT 16,390원)과 달라 "저장된 금액은 바꾸지 않았어요" 문장이 보인다. 숫자는 캡처 확인용 예시
  tx('t36', 3, 16000, '이마트 수내점', '장보기', { source: 'photo', merchant: '이마트 수내점', receipt_path: `${HH}/t36`, transaction_items: [
    { id: 'i36a', name: '국산 대파 1단', quantity: 1, unit_price: 3000, amount: 3000, pack_size: null, pack_unit: null, image_path: null, sort: 1 },
    { id: 'i36b', name: '서울우유 900ml', quantity: 2, unit_price: 2000, amount: 4000, pack_size: 900, pack_unit: 'ml', image_path: null, sort: 2 },
    { id: 'i36c', name: '농심 신라면 5입', quantity: 1, unit_price: 5000, amount: 5000, pack_size: 5, pack_unit: '입', image_path: null, sort: 3 },
    { id: 'i36d', name: '부침두부 300g', quantity: 1, unit_price: 2800, amount: 2800, pack_size: 300, pack_unit: 'g', image_path: null, sort: 4 },
    { id: 'i36e', name: '쭈꾸미 1팩', quantity: 1, unit_price: 1200, amount: 1200, pack_size: null, pack_unit: null, image_path: null, sort: 5 },
  ] }),
  // 쿠팡 주문 하나를 상품마다 나눠 저장한 내역(D-027 같은 영수증 묶음 'sb1'). 수정 시트에서 '함께 나눠 저장한 내역 4건'이 보인다
  ...[['t40', '오뚜기 사과식초 900ml', 2408], ['t41', '샘표 진간장 금F3 1.7L', 5928], ['t42', '청정원 천일염 굵은소금', 3770], ['t43', '배송비', 3000]]
    .map(([id, title, amount], k) => tx(id, 1, amount, title, '장보기', { occurred_on: daysAgo(1), source: 'photo', platform: '쿠팡', save_batch: 'sb1',
      created_at: ago(1500 - k), memo: k < 3 ? '할인 나눠 뺌' : null,
      transaction_items: k < 3 ? [{ id: `i${id}`, name: title, quantity: 1, unit_price: amount, amount, pack_size: null, pack_unit: null, image_path: null, sort: 1 }] : [] })),
]

// 가짜 Supabase는 조건과 상관없이 표의 행을 그대로 돌려주므로(한 건 조회는 첫 행), 상세를 여는 '비비고 왕교자'를 첫 행에 두고 고른 상품(p1)을 붙인다
const groceryItems = [
  ['g5', '비비고 왕교자', '1.05kg', 1, '냉동'],
  ['g1', '삼겹살', '600g', 1, '정육'],
  ['g2', '대파', null, 1, '채소'],
  ['g3', '우유', '900ml', 2, '유제품'],
  ['g4', '계란', '30구', 1, '계란'],
  ['g6', '두부', '300g', 2, '가공'],
  ['g7', '휴지', '30롤', 1, '생활용품'],
].map(([id, name, spec, count, category], i) => ({
  id, household_id: HH, name, spec, count, category, product_key: null, product_id: null, product_qty: null,
  added_by: i % 2 ? YOU : ME, added_at: ago(300 - i), bought_by: null, bought_at: null, paid: null,
}))
groceryItems[0] = { ...groceryItems[0], product_id: 'p1', product_qty: 1 }
groceryItems[5] = { ...groceryItems[5], bought_by: YOU, bought_at: ago(30) }
// 어제 장 봐서 이미 가계부에 넣은 품목(영수증 확인 화면에서 '이미 넣었어요'로 보인다)
groceryItems.push({ id: 'g8', household_id: HH, name: '라면', spec: null, count: 1, category: '가공', product_key: null, product_id: null,
  product_qty: null, added_by: ME, added_at: ago(2000), bought_by: ME, bought_at: ago(1500), paid: 5000, transaction_id: 't7' })
for (const i of groceryItems) i.transaction_id ??= null

function marketRow(item, vrty, grd, ctgry, itemNm, vrtyNm, grdNm, unit, unitSz, cur, w1) {
  return {
    item_cd: item, vrty_cd: vrty, grd_cd: grd, ctgry_cd: ctgry, item_nm: itemNm, vrty_nm: vrtyNm, grd_nm: grdNm, unit, unit_sz: unitSz,
    sgg_cd: '3112', sgg_nm: '성남', mrkt_cd: '0310407', mrkt_nm: 'B-유통', cur_on: day(16), cur_price: cur, prev_on: day(15), prev_price: cur,
    w1_on: day(8), w1_price: w1, m1_on: null, m1_price: null, y1_on: null, y1_price: null, low: cur, high: cur + 900, markets: 8,
    first_on: day(1), days: 12, fetched_at: ago(120),
  }
}

// ── 레시피 탭(가짜 응답) ─────────────────────────────────────────────
// 기준 답안 v2(docs/recipes/contract/examples)를 recipe 스키마의 줄(recipes·ingredients·steps)로 풀어 쓴다. 이름·분량은 캡처 확인용 예시.
const GOLD = JSON.parse(readFileSync(new URL('../docs/recipes/contract/examples/youtube-AkX6uA4BaDs.json', import.meta.url), 'utf8'))
const GOLD_KEYS = {
  '돼지 앞다리살': 'pork_shoulder', 설탕: 'sugar', 올리고당: 'oligosaccharide', 미림: 'mirin', 간장: 'soy_sauce', 고춧가루: 'gochugaru', 고추장: 'gochujang',
  '다진 마늘': 'minced_garlic', 굴소스: 'oyster_sauce', 후추: 'black_pepper', 카레가루: 'curry_powder', 양파: 'onion', 대파: 'green_onion', 깻잎: 'perilla_leaf',
  참기름: 'sesame_oil', 통깨: 'sesame_seed',
}
const R_GOLD = '00000000-0000-4000-8000-0000000000c1'
const R_LONG = '00000000-0000-4000-8000-0000000000c2'
const R_REVIEW = '00000000-0000-4000-8000-0000000000c3'
const R_STEW = '00000000-0000-4000-8000-0000000000c4'
const R_PASTA = '00000000-0000-4000-8000-0000000000c5'
const LONG_TITLE = '[자취생 필수] 전자레인지로 5분 만에 끝내는 순두부 계란찜 완벽 레시피 총정리, 실패 없는 물 양과 시간까지 한 번에'

/** 계약 v2 한 편 → recipe.recipes 한 줄 + ingredients·steps 줄들 */
function recipeRows(c, { id, status = 'saved', added, keys = {}, extra = {} }) {
  const row = {
    id, household_id: HH, status, title: c.title, summary: c.summary ?? null,
    source_kind: c.source.kind, source_key: c.source.key, source_url: c.source.url, source_title: c.source.title ?? null, channel: c.source.channel ?? null,
    published_on: c.source.published_on ?? null, duration_seconds: c.source.duration_seconds ?? null,
    servings: c.servings.value ?? null, servings_origin: c.servings.origin ?? null, servings_basis: c.servings.basis ?? null, servings_suggested: c.servings.suggested ?? null,
    cuisine: c.tags.cuisine, mains: c.tags.mains, main_details: c.tags.main_details, methods: c.tags.methods, occasions: c.tags.occasions,
    difficulty: null, difficulty_basis: null, measuring_tool: c.measuring_tool ?? null, measuring_tool_basis: c.measuring_tool_basis ?? [],
    principles: c.principles ?? [], conflicts: c.conflicts ?? [], glossary: c.glossary ?? [], corrections: c.corrections ?? [], review_items: c.review_items ?? [],
    review_count: (c.review_items ?? []).length, extraction: c.extraction, memo: null, rating: null, favorite: false, added_at: added, updated_at: added, ...extra,
  }
  const ingredients = c.ingredients.map((g, i) => ({
    id: `${id}-i${i}`, recipe_id: id, household_id: HH, position: i + 1, section: g.section ?? null, name: g.name, amount: g.amount ?? null, unit: g.unit ?? null,
    amount_text: g.amount_text ?? null, note: g.note ?? null, optional: g.optional ?? false, origin: g.origin, at_seconds: g.at_seconds ?? null,
    suggested_amount: g.suggested_amount ?? null, suggested_unit: g.suggested_unit ?? null, ingredient_key: keys[g.name] ?? null, needs_review: false,
  }))
  const steps = c.steps.map((t, i) => ({
    id: `${id}-s${i}`, recipe_id: id, household_id: HH, position: i + 1, title: t.title, body: t.body, heat: t.heat ?? null, cue: t.cue ?? null,
    cue_origin: t.cue_origin ?? null, editor_tip: t.editor_tip ?? null, timer_seconds: t.timer_seconds ?? null, video_start_seconds: t.video_start_seconds ?? null,
    uses: t.uses ?? [], origin: t.origin, needs_review: false,
  }))
  return { row, ingredients, steps }
}
const mini = (key, title, tags, ing, steps, extra = {}) => ({
  contract_version: '2',
  source: { kind: 'youtube', key: `youtube:${key}`, url: `https://www.youtube.com/watch?v=${key}`, title, channel: '예시 채널', duration_seconds: 420 },
  title, summary: null, servings: { value: 2, origin: 'description', basis: null, suggested: null },
  tags: { cuisine: '한식', mains: [], main_details: [], methods: [], occasions: ['반찬'], ...tags },
  ingredients: ing, measuring_tool: '계량스푼', measuring_tool_basis: [],
  steps: steps.map(([t, b, more = {}]) => ({ title: t, body: b, origin: 'description', ...more })),
  principles: [], conflicts: [], glossary: [], corrections: [], review_items: [],
  extraction: { levels: ['L0'], transcript_kind: 'none', tools: [], extracted_by: 'demo', extracted_at: '2026-11-18T11:10:00+09:00' }, ...extra,
})
const gi = (name, amount, unit, more = {}) => ({ name, amount, unit, origin: 'description', optional: false, ...more })

// 기준 답안: 말 4:02(간장), 용어 풀이, 인분은 덧붙임 2인분, 타이머·덧붙임 한 줄을 하나씩 얹는다
const goldC = structuredClone(GOLD)
goldC.measuring_tool = '계량스푼'
goldC.ingredients.find((g) => g.name === '간장').origin = 'asr'
goldC.ingredients.find((g) => g.name === '간장').at_seconds = 242
goldC.glossary = [
  { term: '미림', body: '요리용 단맛 나는 술이에요.', origin: 'editor', at_seconds: null },
  { term: '핏물', body: '고기에서 나오는 붉은 물이에요.', origin: 'asr', at_seconds: 83 },
]
goldC.steps[8] = { ...goldC.steps[8], timer_seconds: 240, cue: goldC.steps[8].cue ?? '국물이 거의 없고 고기에 윤기가 돌 때', cue_origin: 'description' }
goldC.steps[2] = { ...goldC.steps[2], editor_tip: '고기가 붙으면 약불을 유지하고 젓지 말고 한 번만 뒤집어요.' }
const gold = recipeRows(goldC, { id: R_GOLD, added: ago(60 * 24 * 3), keys: GOLD_KEYS, extra: {
  difficulty: '보통', difficulty_basis: { required: 14, steps: 12, heavy: false }, favorite: true, rating: 4, memo: '양념을 한 번에 두 배로 만들어 두면 편해요.',
} })

const longC = mini('Lng0Egg5Min', LONG_TITLE, { mains: ['달걀', '두부·콩'], main_details: ['순두부'], methods: ['찜'], occasions: ['반찬', '한그릇'] },
  [gi('순두부', 1, '봉', { amount_text: null }), gi('달걀', 2, '개'), gi('새우젓', 1, '작은술')],
  [['순두부 풀기', '그릇에 순두부를 담고 숟가락으로 곱게 푼다.'], ['달걀 넣기', '달걀과 새우젓을 넣어 섞는다.'], ['돌리기', '랩을 씌워 전자레인지에 넣는다.', { timer_seconds: 180 }]])
const long = recipeRows(longC, { id: R_LONG, added: ago(60 * 24 * 2), keys: { 순두부: 'soft_tofu', 달걀: 'egg' }, extra: { difficulty: '쉬움', difficulty_basis: { required: 3, steps: 3, heavy: false } } })

const reviewC = mini('Gul0Nodl3Kk', '들기름 막국수', { mains: ['면'], main_details: ['메밀면'], methods: ['비빔'], occasions: ['한그릇'] },
  [gi('메밀면', 200, 'g'), gi('들기름', 2, '큰술', { origin: 'caption_auto', at_seconds: 132 }), gi('간장', 1, '큰술'), gi('김가루', null, null, { amount_text: '듬뿍' })],
  [['면 삶기', '끓는 물에 면을 넣고 삶아 찬물에 헹군다.'], ['비비기', '들기름과 간장을 넣고 비빈다.']],
  {
    measuring_tool: '확인 못 함',
    conflicts: [{ about: '면 삶는 시간', chosen: '4분', chosen_origin: 'description', other: '5분', other_origin: 'caption_auto', video_start_seconds: 95, note: '면 굵기에 따라 달라요' }],
    review_items: [
      { target: 'ingredients[1].amount', reason: '자동 자막이 "두 큰술"과 "세 큰술"로 엇갈려요', candidates: [{ value: '2큰술', origin: 'caption_auto', at_seconds: 132 }, { value: '3큰술', origin: 'asr', at_seconds: 210 }] },
      { target: 'measuring_tool', reason: '큰술이 계량스푼인지 밥숟가락인지 영상에서 알 수 없어요', candidates: [] },
      { target: 'conflicts[0]', reason: '설명란과 자막의 삶는 시간이 달라요', candidates: [] },
    ],
  })
// 후보 값은 처리기가 쓰는 꼴(_shared/recipeValue.ts: "2큰술")이다
const review = recipeRows(reviewC, { id: R_REVIEW, status: 'review', added: ago(60 * 5), keys: { 메밀면: 'buckwheat_noodle', 들기름: 'perilla_oil', 간장: 'soy_sauce' }, extra: { difficulty: '쉬움', difficulty_basis: { required: 4, steps: 2, heavy: false } } })

const stewC = mini('Stw0Doenjang', '두부 듬뿍 된장찌개', { mains: ['두부·콩'], main_details: ['두부'], methods: ['찌개·전골'], occasions: ['국물'] },
  [gi('된장', 2, '큰술'), gi('두부', 1, '모'), gi('애호박', 0.5, '개')], [['끓이기', '물에 된장을 풀고 재료를 넣어 끓인다.']])
const stew = recipeRows(stewC, { id: R_STEW, added: ago(60 * 24 * 9), keys: { 된장: 'doenjang', 두부: 'tofu', 애호박: 'zucchini' }, extra: { difficulty: '쉬움', difficulty_basis: { required: 3, steps: 1, heavy: false } } })

const pastaC = mini('Pst0Cream3Mm', '버섯 크림 파스타', { cuisine: '양식', mains: ['면'], main_details: ['스파게티면'], methods: ['볶음'], occasions: ['손님상'] },
  [gi('스파게티면', 200, 'g'), gi('양송이버섯', 6, '개'), gi('생크림', 200, 'ml')], [['삶기', '면을 삶는다.'], ['소스', '버섯을 볶고 생크림을 넣는다.']])
// 사람이 고른 난이도(셈한 근거 없음): 상세에 "난이도 보통 · 직접 고침"으로 보인다
const pasta = recipeRows(pastaC, { id: R_PASTA, added: ago(60 * 24 * 20), keys: { 스파게티면: 'spaghetti', 양송이버섯: 'mushroom', 생크림: 'heavy_cream' }, extra: { difficulty: '보통', favorite: true } })

const ALL_RECIPES = [gold, long, review, stew, pasta]
const RECIPE_DICT = [
  ['pork_shoulder', '돼지 앞다리살', ['앞다리살'], '육류'], ['sugar', '설탕', [], '장·양념·소스'], ['oligosaccharide', '올리고당', [], '장·양념·소스'], ['mirin', '미림', ['맛술'], '장·양념·소스'],
  ['soy_sauce', '간장', ['진간장'], '장·양념·소스'], ['gochugaru', '고춧가루', [], '장·양념·소스'], ['gochujang', '고추장', [], '장·양념·소스'],
  ['minced_garlic', '다진 마늘', [], '채소'], ['oyster_sauce', '굴소스', [], '장·양념·소스'], ['black_pepper', '후추', [], '허브·향신료'], ['curry_powder', '카레가루', [], '허브·향신료'],
  ['onion', '양파', [], '채소'], ['green_onion', '대파', ['파'], '채소'], ['perilla_leaf', '깻잎', [], '채소'], ['sesame_oil', '참기름', [], '유지'], ['sesame_seed', '통깨', ['참깨'], '견과·종실'],
  ['egg', '계란', ['달걀'], '유제품·난류'], ['tofu', '두부', [], '콩·두류'], ['soft_tofu', '순두부', [], '콩·두류'], ['doenjang', '된장', [], '장·양념·소스'], ['zucchini', '애호박', [], '채소'],
  ['buckwheat_noodle', '메밀면', [], '곡물·전분'], ['perilla_oil', '들기름', [], '유지'], ['spaghetti', '스파게티면', [], '곡물·전분'], ['mushroom', '양송이버섯', [], '버섯'], ['heavy_cream', '생크림', [], '유제품·난류'],
].map(([id, name, aliases, category]) => ({ id, name, aliases, category }))
const RECIPE_PANTRY = [
  ['soy_sauce', 'always'], ['doenjang', 'always'], ['sugar', 'always'], ['sesame_oil', 'always'], ['black_pepper', 'always'], ['sesame_seed', 'always'],
  ['green_onion', 'have'], ['zucchini', 'have'], ['gochujang', 'have'], ['gochugaru', 'have'], ['soft_tofu', 'have'],
].map(([k, state]) => ({ household_id: HH, ingredient_key: k, state, source: state === 'have' && k === 'soft_tofu' ? 'grocery' : 'manual', added_by: ME, noted_at: ago(500) }))
// recipe.cookable과 같은 셈: 사전 키가 있는 필수 재료 need개 중 가진 것(늘 있음·지금 있음) have개
const cookRow = (r) => {
  const keys = [...new Set(r.ingredients.filter((g) => g.ingredient_key && !g.optional).map((g) => g.ingredient_key))]
  const missing = keys.filter((k) => !RECIPE_PANTRY.some((p) => p.ingredient_key === k))
  return { recipe_id: r.row.id, have: keys.length - missing.length, need: keys.length, missing }
}
const RECIPE_INBOX = [
  { id: 'job-wait', household_id: HH, url: 'https://www.youtube.com/watch?v=Wt0Aaaa1111', source_key: 'youtube:Wt0Aaaa1111', state: 'waiting', stage: null, fail_reason: null, recipe_id: null, attempts: 0, added_at: ago(12) },
  { id: 'job-run', household_id: HH, url: 'https://www.youtube.com/watch?v=Rn0Bbbb2222', source_key: 'youtube:Rn0Bbbb2222', state: 'processing', stage: '레시피 정리 중', fail_reason: null, recipe_id: null, attempts: 1, added_at: ago(4) },
  { id: 'job-fail', household_id: HH, url: 'https://www.youtube.com/shorts/Fl0Cccc3333', source_key: 'youtube:Fl0Cccc3333', state: 'failed', stage: null, fail_reason: '자막과 설명란에서 레시피를 찾지 못했어요', recipe_id: null, attempts: 3, added_at: ago(90) },
  { id: 'job-done', household_id: HH, url: 'https://www.youtube.com/watch?v=AkX6uA4BaDs', source_key: 'youtube:AkX6uA4BaDs', state: 'done', stage: null, fail_reason: null, recipe_id: R_GOLD, attempts: 1, added_at: ago(60 * 24 * 3) },
]
/** 장보기에서 최근 산 것(가진 재료 화면의 "장보기에서 산 것 N개를 넣을까요?"). 레시피 장면에서만 grocery.items에 더한다 */
export const RECIPE_BOUGHT = [['gb1', '양파', 3000], ['gb2', '계란', 2500], ['gb3', '두부', 1500]].map(([id, name, min]) => ({
  id, household_id: HH, name, spec: null, count: 1, category: '채소', product_key: null, product_id: null, product_qty: null,
  added_by: ME, added_at: ago(min + 60), bought_by: ME, bought_at: ago(min), paid: null, transaction_id: null,
}))

/** `${스키마}.${표 또는 rpc/함수}` → 응답 행 */
export const TABLES = {
  'recipe.recipes': ALL_RECIPES.map((r) => r.row),
  'recipe.ingredients': ALL_RECIPES.flatMap((r) => r.ingredients),
  'recipe.steps': ALL_RECIPES.flatMap((r) => r.steps),
  'recipe.inbox': RECIPE_INBOX,
  // 처리기가 20분째 보이지 않는 모습: 12분 기다린 줄에 "맥이 켜지면 처리돼요"가 붙는다(끊김 기준 12분).
  // 사본을 쓰지 못한 모습도 함께: 처리 줄 아래에 "사본: 옵시디언 폴더에 쓰지 못했어요 (8분 전 확인)" 한 줄
  'recipe.worker_status': [{ last_seen_at: ago(20), version: 'demo', export_issue: '옵시디언 폴더에 쓰지 못했어요', export_checked_at: ago(8) }],
  'recipe.pantry': RECIPE_PANTRY,
  'recipe.ingredient_dict': RECIPE_DICT,
  'recipe.rpc/cookable': ALL_RECIPES.map(cookRow),
  'public.households': [{ id: HH, name: '우리집', invite_code: 'ABCD2345' }],
  'public.members': [
    { household_id: HH, user_id: ME, display_name: '태완', role: 'owner', spouse_role: 'husband' },
    { household_id: HH, user_id: YOU, display_name: '배우자', role: 'partner', spouse_role: 'wife' },
  ],
  'public.payment_methods': [],
  // 보관함의 화면 확인용 예시. 실제 가격 정보가 아니다.
  'grocery.purchase_wishes': [
    { id: 'wish1', household_id: HH, title: '거실에 둘 스탠드', url: 'https://shop.example/lamp', target_price: 120000, memo: '소파 옆에 두기. 둘이 색상을 골라 보자.',
      saved_price: 148000, price_source: '다나와', price_checked_at: ago(120), price_note: '1개 기준 · 검색 표시 가격 · 배송비 확인 필요', bought_at: null, created_by: YOU, created_at: ago(125) },
    { id: 'wish2', household_id: HH, title: '주말에 쓸 커피 머신', url: null, target_price: 300000, memo: '세척이 쉬운 것으로. 서두르지 않고 골라요.',
      saved_price: null, price_source: null, price_checked_at: null, price_note: null, bought_at: null, created_by: ME, created_at: ago(200) },
    { id: 'wish3', household_id: HH, title: '식탁 의자 두 개', url: null, target_price: null, memo: '식탁 색에 맞춰 골랐어요.',
      saved_price: null, price_source: null, price_checked_at: null, price_note: null, bought_at: ago(1440), created_by: YOU, created_at: ago(2000) },
  ],
  'public.categories': categories,
  // 기념일(D-033): 카테고리·반복(2년마다, 매달)이 있는 것까지. 10월 말 기준 30일 안에 넷이 와서 넓은 화면 칩 줄이 넘친다
  'public.anniversaries': [
    { id: 'a1', household_id: HH, name: '결혼기념일', kind: 'couple', category: '기념일', lunar: false, month: 11, day: 2, repeat_unit: 'year', repeat_every: 1, start_year: null },
    { id: 'a2', household_id: HH, name: '엄마 생신', kind: 'birthday', category: '생일', lunar: false, month: 11, day: 8, repeat_unit: 'year', repeat_every: 1, start_year: null },
    { id: 'a3', household_id: HH, name: '할머니 기일', kind: 'memorial', category: '추모', lunar: false, month: 11, day: 15, repeat_unit: 'year', repeat_every: 1, start_year: null },
    { id: 'a4', household_id: HH, name: '건강검진', kind: 'other', category: '병원', lunar: false, month: 11, day: 20, repeat_unit: 'year', repeat_every: 2, start_year: 2024 },
    { id: 'a5', household_id: HH, name: '아이 용돈', kind: 'other', category: '용돈', lunar: false, month: 1, day: 1, repeat_unit: 'month', repeat_every: 1, start_year: 2026 },
  ],
  'public.events': [],
  // 함께 기억할 것(D-038): 고정 둘(달력 화면 묶음에 보인다)과 고정 안 한 셋. 화면 확인용 예시 번호다
  'public.notes': [
    { id: 'n1', household_id: HH, title: '관리사무소 전화번호', body: '031-000-0000\n평일 9시~18시, 점심 12시~13시는 안 받아요.', pinned: true,
      created_by: ME, updated_by: YOU, created_at: ago(60 * 24 * 40), updated_at: ago(60 * 26) },
    { id: 'n2', household_id: HH, title: '정수기 필터 바꾸는 때', body: '석 달마다. 지난번은 8월 말에 바꿨어요.\n필터 모델: 앞면 스티커 참고', pinned: true,
      created_by: YOU, updated_by: YOU, created_at: ago(60 * 24 * 12), updated_at: ago(60 * 24 * 12) },
    { id: 'n3', household_id: HH, title: '양가 선물 취향', body: '어머님: 꽃보다 과일, 단 것은 덜 좋아하심\n장모님: 스카프, 밝은 색\n아버님: 등산 양말', pinned: false,
      created_by: YOU, updated_by: ME, created_at: ago(60 * 24 * 30), updated_at: ago(60 * 3) },
    { id: 'n4', household_id: HH, title: '자동차 타이어 공기압', body: '앞 36, 뒤 36 (운전석 문 안쪽 표시)', pinned: false,
      created_by: ME, updated_by: ME, created_at: ago(60 * 24 * 50), updated_at: ago(60 * 24 * 50) },
    { id: 'n5', household_id: HH, title: '분리수거 요일', body: null, pinned: false,
      created_by: YOU, updated_by: YOU, created_at: ago(60 * 24 * 70), updated_at: ago(60 * 24 * 70) },
  ],
  'public.transactions': transactions,
  // 고정 탭: 계속 내는 구독 하나와 기간(6개월)을 정한 고정지출 하나(취득세 할부). 금액은 캡처 확인용 예시
  'public.recurring': [
    { id: 'r1', household_id: HH, kind: 'subscription', type: 'expense', title: '넷플릭스', amount: 17000, day_of_month: 5, every_months: 1,
      category_id: categories.find((c) => c.name === '구독')?.id ?? null, payment_method_id: null, scope: 'shared', start_month: '2026-01-01',
      end_month: null, generated_through: null, active: true, memo: null, installment_months: null, created_by: ME, created_at: ago(200), updated_at: ago(200) },
    { id: 'r2', household_id: HH, kind: 'fixed', type: 'expense', title: '자동차 취득세 할부', amount: 120000, day_of_month: 10, every_months: 1,
      category_id: categories.find((c) => c.name === '세금·수수료')?.id ?? null, payment_method_id: null, scope: 'shared', start_month: '2026-09-01',
      end_month: '2027-02-01', generated_through: null, active: true, memo: null, installment_months: null, created_by: ME, created_at: ago(40), updated_at: ago(40) },
    { id: 'r3', household_id: HH, kind: 'utility', type: 'expense', title: '아파트 관리비', amount: null, day_of_month: 25, every_months: 1,
      category_id: categories.find((c) => c.name === '관리비')?.id ?? null, payment_method_id: null, scope: 'shared', start_month: '2026-01-01',
      end_month: null, generated_through: null, active: true, memo: null, installment_months: null, created_by: ME, created_at: ago(200), updated_at: ago(200) },
    { id: 'r4', household_id: HH, kind: 'installment', type: 'expense', title: '냉장고', amount: 100000, day_of_month: 15, every_months: 1,
      category_id: null, payment_method_id: null, scope: 'shared', start_month: '2026-09-01',
      end_month: '2027-01-01', generated_through: null, active: true, memo: null, installment_months: 6, created_by: ME, created_at: ago(50), updated_at: ago(50) },
    // 말일에 내는 고정지출: 이번 달 달력에서 오늘 뒤 예정분(D-030, '이번 달 남은 고정지출')이 보인다. 말일이 오늘이면 예정이 아니라 보이지 않는다
    { id: 'r6', household_id: HH, kind: 'fixed', type: 'expense', title: '휴대폰 요금', amount: 55000, day_of_month: 31, every_months: 1,
      category_id: categories.find((c) => c.name === '통신')?.id ?? null, payment_method_id: null, scope: 'shared', start_month: '2026-01-01',
      end_month: null, generated_through: null, active: true, memo: null, installment_months: null, created_by: ME, created_at: ago(200), updated_at: ago(200) },
    // 꺼 둔 구독 하나(고정 탭에서 꺼짐 표시가 켜진 줄과 구별되는지 캡처로 본다)
    { id: 'r5', household_id: HH, kind: 'subscription', type: 'expense', title: '헬스장', amount: 55000, day_of_month: 20, every_months: 1,
      category_id: null, payment_method_id: null, scope: 'husband', start_month: '2026-03-01',
      end_month: null, generated_through: null, active: false, memo: null, installment_months: null, created_by: ME, created_at: ago(200), updated_at: ago(30) },
  ],
  'public.utility_bills': [],
  'public.fuel_fills': FUEL.map((f, i) => ({ id: `f${i}`, household_id: HH, transaction_id: f.id, liters: f.liters, price_per_liter: f.price_per_liter, fuel_type: f.fuel_type,
    created_by: ME, created_at: ago(60), transactions: { occurred_on: f.occurred_on, amount: f.amount, title: f.title } })),
  'public.rpc/generate_recurring': 0,
  'public.rpc/monthly_totals': [],
  'public.rpc/export_token': null,
  'grocery.items': groceryItems,
  'grocery.item_searches': groceryItems
    .filter((i) => !['정육', '수산', '채소', '과일'].includes(i.category))
    .map((i) => ({ item_id: i.id, status: 'done', candidate_count: 3, updated_at: ago(20) })),
  'grocery.rpc/item_alerts': [],
  // 상세(비비고 왕교자, 고른 상품 p1)의 응답: 숫자는 캡처 확인용 예시(실제 다나와 값 아님)
  'grocery.rpc/item_prices': [{ item_id: 'g5', price: 10380, seller: '예시몰 A', source: 'danawa', qty: 1, delivery: 3000, checked_at: ago(60) }],
  'grocery.products': [{ id: 'p1', source_id: '5643303', name: 'CJ제일제당 비비고 왕교자 1.05kg', image_url: null, rating: 4.8, review_count: 9099, rated_at: ago(60) }],
  'grocery.price_checks': [{ id: 'c1', checked_at: ago(60), ok: true, error: null }],
  'grocery.price_quotes': [
    { qty: 1, seller: '예시몰 A', price: 10380, delivery: 3000, unit_price: null, unit_label: null, mall_count: null },
    { qty: 1, seller: null, price: 10380, delivery: null, unit_price: 989, unit_label: '100g', mall_count: 26 },
  ],
  'grocery.captured_quotes': [],
  'grocery.item_candidates': [],
  'grocery.product_info': [],
  'grocery.rpc/item_safety': [],
  'grocery.rpc/shop_prices': [],
  'grocery.rpc/item_store_link': [],
  'grocery.rpc/item_store_prices': [],
  'grocery.rpc/our_purchases': [],
  'grocery.sync_runs': ['I0490', 'I2620', 'I2715', 'kamis'].map((source) => ({ source, ran_at: ago(180) })),
  'grocery.rpc/last_synced': ['I0490', 'I2620', 'I2715', 'kamis'].map((source) => ({ source, ran_at: ago(180) })),
  // 시세판(D-012) 두 줄: 숫자는 캡처 확인용 예시(실제 조사값 아님)
  'grocery.rpc/market_board': [
    marketRow('246', '00', '04', '200', '파', '대파', '상품', 'kg', '1', 1980, 2100),
    marketRow('245', '00', '04', '200', '양파', '양파', '상품', 'kg', '1', 1960, 2060),
  ],
  'grocery.rpc/market_trend': [],
  'grocery.watch': [{ item_cd: '246', vrty_cd: '00', grd_cd: '04' }],
  'grocery.food_alerts': [],
}

/** 영수증 사진 분석(extract-entries) 가짜 응답: 장보기 목록과 이름이 맞는 상품이 섞인 마트 영수증 */
export const RECEIPT = {
  model: 'claude-sonnet-5-5',
  note: null,
  entries: [{
    date: daysAgo(0), time: '18:20', merchant: '이마트 분당점', platform: null, amount: 16390, is_income: false, is_cancellation: false,
    card_last4: null, payment_hint: null, installment_months: null, category: '장보기', type: 'expense', items_match: true, fuel: null,
    items: [
      { name: '국산 대파 1단', is_product: true, quantity: 1, unit_price: 3000, amount: 3000, pack_size: null, pack_unit: null, category: '장보기', image_box: null },
      // 상품 줄에 딸린 행사할인은 서버가 접어 보낸다(D-051): 인쇄 5,000원 − 1,000원 → 4,000원, 1개 2,000원
      { name: '서울우유 900ml', is_product: true, quantity: 2, unit_price: 2000, amount: 4000, discount: -1000, pack_size: 900, pack_unit: 'ml', category: '장보기', image_box: null },
      { name: '농심 신라면 5입', is_product: true, quantity: 1, unit_price: 5000, amount: 5000, pack_size: 5, pack_unit: '입', category: '장보기', image_box: null },
      { name: '부침두부 300g', is_product: true, quantity: 1, unit_price: 2800, amount: 2800, pack_size: 300, pack_unit: 'g', category: '장보기', image_box: null },
      { name: '포카칩 오리지널 66g', is_product: true, quantity: 1, unit_price: 1590, amount: 1590, pack_size: 66, pack_unit: 'g', category: '장보기', image_box: null },
    ],
  }],
}

/** 수정 시트의 영수증 사진 칸(D-053)에 보일 가짜 영수증 그림(SVG). 실제 영수증이 아니라 캡처 확인용 모양이다 */
const receiptLine = (y, name, amount) => `<text x="40" y="${y}" font-size="24">${name}</text><text x="560" y="${y}" font-size="24" text-anchor="end">${amount}</text>`
export const RECEIPT_IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900" font-family="system-ui, sans-serif" fill="#1f2328">
<rect width="600" height="900" fill="#fbfaf6"/>
<text x="300" y="80" font-size="36" font-weight="700" text-anchor="middle">이마트 수내점</text>
<text x="300" y="120" font-size="22" text-anchor="middle" fill="#5a5f66">2026-11-03 18:20  POS 03  No.0241</text>
<line x1="40" y1="150" x2="560" y2="150" stroke="#1f2328" stroke-dasharray="6 6"/>
${receiptLine(200, '국산 대파 1단', '3,000')}
${receiptLine(246, '서울우유 900ml  2', '5,000')}
<text x="60" y="284" font-size="22" fill="#5a5f66">행사할인</text><text x="560" y="284" font-size="22" text-anchor="end" fill="#5a5f66">-1,000</text>
${receiptLine(330, '농심 신라면 5입', '5,000')}
${receiptLine(376, '부침두부 300g', '2,800')}
${receiptLine(422, '포카칩 오리지널 66g', '1,590')}
<line x1="40" y1="470" x2="560" y2="470" stroke="#1f2328" stroke-dasharray="6 6"/>
<text x="40" y="530" font-size="28" font-weight="700">합계</text><text x="560" y="530" font-size="28" font-weight="700" text-anchor="end">16,390</text>
<text x="40" y="580" font-size="22">신용카드</text><text x="560" y="580" font-size="22" text-anchor="end">16,390</text>
<text x="300" y="720" font-size="20" text-anchor="middle" fill="#5a5f66">화면 확인용 가짜 영수증</text>
<rect x="120" y="760" width="360" height="60" fill="#1f2328"/>
</svg>`

/** 긴 영수증을 두 장으로 나눠 찍은 가짜 응답(D-029): 1번은 머리·앞 품목(아래 잘림), 2번은 머리 없이 이어지는 품목과 합계.
 *  앱이 한 내역으로 잇고 '사진 1~2번을 긴 영수증 한 장으로' 안내를 붙이는지 본다. 숫자는 캡처 확인용 예시 */
const line = (name, amount, quantity = 1) => ({ name, is_product: true, quantity, unit_price: amount / quantity, amount, pack_size: null, pack_unit: null, category: '장보기', image_box: null })
export const LONG_RECEIPT = {
  model: 'claude-sonnet-5-5',
  note: null,
  entries: [
    { date: daysAgo(1), time: '19:05', merchant: '이마트 분당점', platform: null, amount: 15380, is_income: false, is_cancellation: false,
      card_last4: null, payment_hint: null, installment_months: null, category: '장보기', type: 'expense', items_match: true, fuel: null,
      items: [line('국산 대파 1단', 3000), line('서울우유 900ml', 5000, 2), line('부침두부 300g', 2800), line('농심 신라면 5입', 4580)],
      images: [1], continues_from_previous: false, continues_to_next: true },
    { date: null, time: null, merchant: '', platform: null, amount: 24770, is_income: false, is_cancellation: false,
      card_last4: '4821', payment_hint: '신한카드', installment_months: null, category: '장보기', type: 'expense', items_match: false, fuel: null,
      items: [line('계란 30구', 7980), line('포카칩 오리지널 66g', 1410)],
      images: [2], continues_from_previous: true, continues_to_next: false },
  ],
}

/** 주유소 영수증 가짜 응답(영수증 확인 화면의 주유 칸). 리터·단가는 캡처 확인용 예시 */
export const FUEL_RECEIPT = {
  model: 'claude-sonnet-5-5',
  note: null,
  entries: [{
    date: daysAgo(0), time: '08:12', merchant: 'GS칼텍스 분당주유소', platform: null, amount: 59990, is_income: false, is_cancellation: false,
    card_last4: null, payment_hint: null, installment_months: null, category: '차량·주유', type: 'expense', items_match: null, items: [],
    fuel: { liters: 35.6, price_per_liter: 1685, fuel_type: '휘발유' },
  }],
}

export const USER = {
  id: ME, aud: 'authenticated', role: 'authenticated', email: 'demo@example.com',
  app_metadata: { provider: 'email', household_id: HH }, user_metadata: {}, created_at: '2026-10-01T00:00:00Z',
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
/** 서명 없는 가짜 토큰. 실제 서버로 가지 않으므로 검증되지 않는다 */
export function fakeSession() {
  const exp = Math.floor(Date.now() / 1000) + 365 * 24 * 3600
  const access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ME, aud: 'authenticated', role: 'authenticated', exp })}.fake`
  return { access_token, token_type: 'bearer', expires_in: 365 * 24 * 3600, expires_at: exp, refresh_token: 'fake', user: USER }
}

// 관리비 고지서 읽기 응답(가짜): 지난달 분, 납부 마감은 이번 달 26일. 숫자는 캡처 확인용 예시
export const BILL = {
  model: 'claude-sonnet-5-5',
  bill: {
    is_bill: true, bill_month: prevYm, due_date: `${ym}-26`, total: 167860, sum_match: true, note: null,
    charges: [
      { name: '일반관리비', amount: 54000, prev_month: 53000, last_year: 51000 },
      { name: '세대전기료', amount: 61000, prev_month: 58000, last_year: null },
      { name: '난방비', amount: 52860, prev_month: null, last_year: 60000 },
    ],
    usages: [
      { name: '전기', amount: 312, unit: 'kWh', prev_month: 280, last_year: 350 },
      { name: '수도', amount: 12, unit: 'm³', prev_month: 10, last_year: null },
    ],
  },
}

// 알아보기 탭(D-035) 화면 캡처용 함수 응답(값은 캡처용으로 지은 것, 실제 기상청·에어코리아·다나와 값이 아니다)
const kstNow = new Date(Date.now() + 9 * 3600_000)
const kDate = (d) => d.toISOString().slice(0, 10)
const kHour = (h) => `${kDate(kstNow)}T${String(h).padStart(2, '0')}:00:00+09:00`
const hourAgo = Math.max(0, kstNow.getUTCHours() - 1)
export const EXPLORE_WEATHER = {
  lat: 37.42, lng: 127.13,
  weather: {
    status: 'ok',
    now: { observedAt: kHour(hourAgo), temp: 12.3, humidity: 55, rain1h: 0, precip: '없음' },
    issuedAt: kHour(2),
    days: [
      { date: kDate(kstNow), min: 6, max: 17, sky: '구름많음', rainChance: 30, precip: '없음' },
      { date: kDate(new Date(kstNow.getTime() + 86_400_000)), min: 8, max: 14, sky: '흐림', rainChance: 80, precip: '비' },
    ],
  },
  air: {
    status: 'ok',
    station: { name: '예시동', addr: '경기 성남시 분당구 예시로 1', distanceKm: 1.4 },
    measuredAt: kHour(hourAgo),
    pm10: { value: 35, grade: '보통' },
    pm25: { value: 12, grade: '좋음' },
  },
}
export const EXPLORE_WEATHER_NOT_REGISTERED = { lat: 37.42, lng: 127.13, weather: { status: 'not_registered' }, air: { status: 'not_registered' } }
export const EXPLORE_SEARCH = {
  status: 'done', query: '비비고 왕교자', foundAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  items: [
    { pcode: '76322327', name: 'CJ제일제당 비비고 왕교자 1.925kg', imageUrl: null, rating: 4.8, reviewCount: 30512,
      variants: [{ qty: 1, price: 15105, unitPrice: 785, unitLabel: '100g', mallCount: 256 }, { qty: 2, price: 28300, unitPrice: 735, unitLabel: '100g', mallCount: 205 }] },
    { pcode: '115991358', name: 'CJ제일제당 비비고 한식 왕교자 1.5kg', imageUrl: null, rating: 4.7, reviewCount: 1204,
      variants: [{ qty: 1, price: 10580, unitPrice: 703, unitLabel: '100g', mallCount: 91 }] },
    { pcode: '5643303', name: 'CJ제일제당 비비고 왕교자 1.05kg', imageUrl: null, rating: 4.8, reviewCount: 9217,
      variants: [{ qty: 1, price: 10380, unitPrice: 989, unitLabel: '100g', mallCount: 33 }, { qty: 2, price: 19250, unitPrice: 917, unitLabel: '100g', mallCount: 132 }] },
  ],
}
export const EXPLORE_PRODUCT = {
  status: 'done',
  product: { pcode: '76322327', name: 'CJ제일제당 비비고 왕교자 1.925kg', rating: 4.8, reviewCount: 30512, ratedAt: new Date().toISOString() },
  checkedAt: new Date(Date.now() - 60_000).toISOString(),
  pageQty: 1,
  variants: [
    { qty: 1, seller: null, price: 15105, delivery: null, unitPrice: 785, unitLabel: '100g', mallCount: 256 },
    { qty: 2, seller: null, price: 28300, delivery: null, unitPrice: 735, unitLabel: '100g', mallCount: 205 },
  ],
  offers: [
    { qty: 1, seller: '11번가', price: 15990, delivery: null, unitPrice: null, unitLabel: null, mallCount: null },
    { qty: 1, seller: 'G마켓', price: 15105, delivery: 3000, unitPrice: null, unitLabel: null, mallCount: null },
    { qty: 1, seller: '옥션', price: 15400, delivery: 0, unitPrice: null, unitLabel: null, mallCount: null },
    { qty: 1, seller: '롯데ON', price: 16500, delivery: 0, unitPrice: null, unitLabel: null, mallCount: null },
  ],
}
// 알아보기 몰 검색(D-036) 캡처용: 컬리 응답은 2026-10-28 실제 검색 결과의 모양과 값, 다이소는 캡처용으로 지은 상품
export const EXPLORE_KURLY = {
  status: 'done', source: 'kurly', query: '비비고 왕교자', foundAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  items: [
    { id: '5082274', name: '[비비고] 왕교자 만두 대용량 1.05kg', price: 10480, listPrice: 11480, discountRate: 8, soldOut: false, url: 'https://www.kurly.com/goods/5082274', reviews: '9,999+', rating: null, tags: ['샛별배송'] },
    { id: '1001970794', name: '[비비고] 왕교자 1.4KG', price: 13470, listPrice: 15480, discountRate: 12, soldOut: false, url: 'https://www.kurly.com/goods/1001970794', reviews: '9,999+', rating: null, tags: ['샛별배송'] },
    { id: '1000229616', name: '[비비고] 왕교자 455gx2개입', price: 9480, listPrice: 9980, discountRate: 5, soldOut: false, url: 'https://www.kurly.com/goods/1000229616', reviews: '9,999+', rating: null, tags: ['샛별배송'] },
  ],
}
export const EXPLORE_DAISO = {
  status: 'none', source: 'daiso', query: '비비고 왕교자', foundAt: new Date(Date.now() - 2 * 60_000).toISOString(), items: [],
}
// 오늘의집·번개장터·당근(D-036 보충) 캡처용: 2026-10-28 실제 응답의 모양(상품명·값은 캡처용으로 고른 것)
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString()
export const EXPLORE_OHOU = {
  status: 'done', source: 'ohou', query: '비비고 왕교자', foundAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  items: [
    { id: '3320009', name: '[오늘의집 단독] 만두 보관 냉동 밀폐용기 4종 세트', price: 14900, listPrice: 19400, discountRate: 23, soldOut: false, url: 'https://store.ohou.se/goods/3320009', reviews: '1,249', rating: 4.7, tags: ['리샘', '특가', '무료배송'] },
  ],
}
export const EXPLORE_BUNJANG = {
  status: 'done', source: 'bunjang', query: '비비고 왕교자', foundAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  items: [
    { id: '442132021', name: '비비고 왕교자 1.05kg 2봉 미개봉', price: 15000, listPrice: null, discountRate: null, soldOut: false, url: 'https://m.bunjang.co.kr/products/442132021', reviews: null, rating: null, tags: [], place: null, postedAt: hoursAgo(5) },
  ],
}
export const EXPLORE_DAANGN = {
  status: 'done', source: 'daangn', query: '비비고 왕교자', foundAt: new Date(Date.now() - 2 * 60_000).toISOString(), region: '경기도 성남시 중원구 여수동',
  items: [
    { id: 'b2v3w6r6vh1i', name: '비비고 왕교자 냉동 1봉 나눔해요', price: null, listPrice: null, discountRate: null, soldOut: false, url: 'https://www.daangn.com/kr/buy-sell/x-b2v3w6r6vh1i/', reviews: null, rating: null, tags: ['나눔'], place: '수진동', postedAt: hoursAgo(2) },
    { id: 'a5i8e4z16yng', name: '왕교자 만두 3봉 (유통기한 넉넉)', price: 12000, listPrice: null, discountRate: null, soldOut: false, url: 'https://www.daangn.com/kr/buy-sell/x-a5i8e4z16yng/', reviews: null, rating: null, tags: ['예약 중'], place: '여수동', postedAt: hoursAgo(30) },
  ],
}

// 캡처로 일정 넣기 응답(가짜, D-039): 식당 예약(메모가 긴 것), 이미 달력에 있는 치과(EVENT_EXISTING과 겹쳐 빠짐), 결혼식
export const EVENT_CAPTURE = {
  model: 'claude-haiku-5-5',
  note: null,
  events: [
    { title: '을지로 정육식당 저녁 예약', date: `${ym}-24`, time: '18:30', notice: 'booking', warnings: [], images: [1],
      memo: '18:30~20:30 · 4명 · 예약번호 A1234 · 02-123-4567 · 창가 자리, 예약금 1만 원',
      place: '을지로 정육식당', address: '서울 중구 을지로 123', lat: 37.5664, lng: 126.9910 },
    { title: '연세밝은치과 정기 검진', date: `${ym}-27`, time: '10:00', notice: 'booking', warnings: [], images: [1], memo: '스케일링 · 02-555-0101',
      place: '연세밝은치과', address: null, lat: null, lng: null },
    { title: '지수 결혼식', date: `${ym}-28`, time: '12:30', notice: 'booking', warnings: [], images: [1], memo: '3층 그랜드홀',
      place: '더채플앳청담', address: '서울 강남구 선릉로 757', lat: 37.5243, lng: 127.0466 },
  ],
}
// 그 달에 이미 넣어 둔 일정(가구 칸 없이: 가짜 응답의 같음 조건을 그대로 통과한다)
export const EVENT_EXISTING = [{ id: 'ev-dentist', date: `${ym}-27`, time: '10:00', title: '연세밝은치과', memo: null, place: null, address: null, lat: null, lng: null, scope: 'shared' }]
export const EVENT_REVISION_EXISTING = [{ ...EVENT_CAPTURE.events[0], id: 'ev-dinner', scope: 'shared', updated_at: `${ym}-20T03:30:00Z` }]
export const EVENT_REVISION = {
  model: EVENT_CAPTURE.model,
  note: null,
  events: [{
    ...EVENT_CAPTURE.events[0], notice: 'change', previousDate: `${ym}-24`, previousTime: '18:30', bookingNo: 'A1234',
    date: `${ym}-26`, time: '19:00',
  }],
}
export const EVENT_CANCEL = {
  model: EVENT_CAPTURE.model,
  note: null,
  events: [{ ...EVENT_CAPTURE.events[0], notice: 'cancel', bookingNo: 'A1234' }],
}
// 오늘 일정(D-041): 좌표가 있는 장소(길찾기), 주소만 있는 장소(지도 검색), 장소 없는 일정
const today = kst.toISOString().slice(0, 10)
export const EVENT_PLACES = [
  { id: 'ev-dental', date: today, time: '10:00', title: '치과 진료', memo: null, place: null, address: '서울 서초구 강남대로 1', lat: null, lng: null, scope: 'wife' },
  { id: 'ev-buffet', date: today, time: '18:00', title: '더그랜드롯데 서울 라세느 뷔페 예약', memo: '2명 · 일주년 기념',
    place: '더그랜드롯데 서울 라세느', address: '서울 중구 을지로 30 본관 1층', lat: 37.5653, lng: 126.981, scope: 'shared' },
  { id: 'ev-meet', date: today, time: null, title: '동네 모임', memo: null, place: null, address: null, lat: null, lng: null, scope: 'husband' },
]

// 기간·중요도(D-054): 오늘을 낀 기간 일정(하는 중), 며칠 뒤의 사흘짜리 여행(꼭, 채움), 효과 다섯 가지와 보통 일정을 한 달력에
const plus = (n) => new Date(kst.getTime() + n * 86_400_000).toISOString().slice(0, 10)
const evr = (id, title, date, more = {}) => ({ id, date, end_on: null, time: null, title, memo: null, place: null, address: null, lat: null, lng: null, scope: 'shared', priority: 'normal', effect: 'outline', ...more })
export const EVENT_RANGE = [
  evr('er-biz', '부산 출장', plus(-2), { end_on: plus(1), scope: 'husband' }),
  evr('er-dental', '치과 진료', today, { time: '10:00', scope: 'wife', priority: 'high', effect: 'mark' }),
  evr('er-walk', '동네 모임', today, { time: '19:00' }),
  evr('er-trip', '가족 여행', plus(2), { end_on: plus(4), priority: 'must', effect: 'fill', place: '제주공항', address: '제주 제주시 공항로 2', lat: 33.5071, lng: 126.4934 }),
  evr('er-check', '건강검진', plus(3), { time: '08:30', priority: 'must', effect: 'breathe' }),
  evr('er-parents', '부모님 오심', plus(6), { end_on: plus(7), priority: 'high', effect: 'outline' }),
  evr('er-renew', '보험 갱신', plus(9), { priority: 'must', effect: 'bold' }),
  evr('er-gift', '선물 사기', plus(9), { priority: 'high', effect: 'fill' }),
  evr('er-star', '결혼식 축가', plus(11), { time: '12:00', priority: 'must', effect: 'mark' }),
]
/** 가짜 기념일이 몰려 있는 11월까지 달을 몇 번 넘겨야 하는지(11월이면 0) */
export const MONTHS_TO_NOV = (11 - Number(ym.slice(5, 7)) + 12) % 12
/** 가족 여행 가운데 날(여행·건강검진이 겹친다)의 날짜 숫자 */
export const EVENT_RANGE_DAY = Number(plus(3).slice(8, 10))
export const EVENT_WEEKLY = [evr('ev-weekly', '저녁 운동', plus(-14), { time: '19:00', repeat_weeks: 1, repeat_until: plus(45), skipped_on: [plus(-7)] })]
export const HOUSEHOLD_TASKS = [
  { id: 'task-laundry', household_id: HH, title: '세탁물 찾기', due_on: plus(2), assignee_id: ME, completed_at: null, completed_by: null, updated_at: ago(20) },
  { id: 'task-gift', household_id: HH, title: '부모님 선물 주문', due_on: plus(6), assignee_id: YOU, completed_at: null, completed_by: null, updated_at: ago(15) },
  { id: 'task-fuel', household_id: HH, title: '차량 정비 예약', due_on: plus(-1), assignee_id: null, completed_at: ago(60), completed_by: YOU, updated_at: ago(60) },
]
export const EVENT_PAYMENTS = [
  { id: 'ep1', household_id: HH, event_id: 'ev-buffet', title: '예약금', amount: 6500, due_on: today, transaction_id: 't3',
    transaction: { id: 't3', occurred_on: today, amount: 6500, title: '뷔페 예약금' }, updated_at: ago(30) },
  { id: 'ep2', household_id: HH, event_id: 'ev-buffet', title: '잔금', amount: 90000, due_on: plus(2), transaction_id: null, transaction: null, updated_at: ago(30) },
]
export const EVENT_RANGE_MONTH = plus(3).slice(0, 7) === today.slice(0, 7)

// 문자 붙여넣기 응답(가짜, D-046): 열흘 뒤 심포지엄 하나. 붙여넣은 글(EVENT_TEXT_PASTE)에 같은 날짜가 있어 바로 넣는다
const tenDays = new Date(kst.getTime() + 10 * 86_400_000).toISOString().slice(0, 10)
export const EVENT_TEXT_PASTE = `[대한○○학회] 2026 추계 심포지엄 안내\n일시: ${Number(tenDays.slice(5, 7))}월 ${Number(tenDays.slice(8, 10))}일 09:00~17:00\n장소: 코엑스 컨퍼런스룸(남) 401호\n사전등록 필수, 평점 6점`
export const EVENT_TEXT = {
  model: 'claude-haiku-5-5',
  note: null,
  events: [{ title: '대한○○학회 추계 심포지엄', date: tenDays, time: '09:00', notice: 'booking', warnings: [], images: [],
    memo: '09:00~17:00 · 사전등록 필수, 평점 6점', place: '코엑스 컨퍼런스룸(남) 401호', address: null, lat: null, lng: null }],
}
