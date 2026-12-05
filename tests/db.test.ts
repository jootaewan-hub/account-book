// 마이그레이션을 PGlite(브라우저·Node용 Postgres)에 적용해 RLS와 가구 함수를 검증한다.
// Supabase의 auth 스키마, anon/authenticated 역할, realtime publication은 최소한으로 흉내 낸다.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { EXPORT_ITEMS } from './fixtures'
import { isGrocery, MIGRATION_FILES, readMigration } from './grocery/dbSetup'
import { SUPABASE_STUB } from './supabaseStub'

const read = (f: string) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8')
const INIT = read('20261015000000_init.sql')
const ROLES = read('20261015010000_spouse_roles.sql')
// 가계부(public) 마이그레이션 전부, 이름 순. 손으로 나열하지 않아 새 파일이 빠지지 않는다(장보기 파일은 tests/grocery/가 전부 적용한다)
const LEDGER = MIGRATION_FILES.filter((f) => !isGrocery(f)).map(readMigration)


const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const C = '00000000-0000-4000-8000-00000000000c'

let db: PGlite

async function as<T = Record<string, unknown>>(
  uid: string | null,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? ''])
  await db.exec(uid ? 'set role authenticated' : 'set role anon')
  try {
    const res = await db.query<T>(sql, params)
    return res.rows
  } finally {
    await db.exec('reset role')
  }
}

async function errorOf(p: Promise<unknown>): Promise<string> {
  try {
    await p
  } catch (e) {
    return (e as Error).message
  }
  return 'NO_ERROR'
}

let hhA: string
let hhC: string

async function freshDb(migrations: string[]) {
  const d = new PGlite()
  await d.exec(SUPABASE_STUB)
  // 실제처럼 사용자가 먼저 있고 마이그레이션이 뒤에 온다 (20261015170000부터는 새 사용자 행이 막힌다)
  await d.query(`insert into auth.users (id, email) values ($1,'a@x'),($2,'b@x'),($3,'c@x')`, [A, B, C])
  for (const m of migrations) await d.exec(m)
  return d
}

beforeAll(async () => {
  db = await freshDb(LEDGER)
})

describe('가구 만들기와 참여', () => {
  it('create_household가 가구, 멤버, 기본 분류·결제수단을 만든다', async () => {
    const [row] = await as<{ id: string }>(A, `select public.create_household('나', 'husband') as id`)
    hhA = row.id
    const [hh] = await as<{ invite_code: string }>(A, `select invite_code from public.households`)
    expect(hh.invite_code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/)
    const cats = await as(A, `select type, name from public.categories order by type, sort`)
    expect(cats.filter((c) => c.type === 'expense')).toHaveLength(34)
    expect(cats.some((c) => c.name === '미용')).toBe(true)
    expect(cats.some((c) => c.name === '자녀')).toBe(true)
    expect(cats.some((c) => c.name === '욕실·청소')).toBe(true)
    expect(cats.filter((c) => c.type === 'income')).toHaveLength(6)
    const methods = await as<{ name: string; owner: string }>(A, `select name, owner from public.payment_methods order by sort`)
    expect(methods).toEqual([
      { name: '생활비 통장', owner: 'shared' },
      { name: '현금', owner: 'entered_by' },
    ])
    const [me] = await as<{ spouse_role: string }>(A, `select spouse_role from public.members`)
    expect(me.spouse_role).toBe('husband')
  })

  it('가구에 속하지 않은 사람은 가구를 볼 수 없다', async () => {
    expect(await as(B, `select * from public.households`)).toHaveLength(0)
    expect(await as(B, `select * from public.categories`)).toHaveLength(0)
  })

  it('초대 코드는 대소문자·구분자와 상관없이 참여된다', async () => {
    const [hh] = await as<{ invite_code: string }>(A, `select invite_code from public.households`)
    const messy = `${hh.invite_code.slice(0, 4).toLowerCase()}-${hh.invite_code.slice(4)}`
    const [row] = await as<{ id: string }>(B, `select public.join_household($1, '와이프') as id`, [messy])
    expect(row.id).toBe(hhA)
    const members = await as<{ user_id: string; spouse_role: string }>(B, `select user_id, spouse_role from public.members order by role`)
    expect(members).toEqual([{ user_id: A, spouse_role: 'husband' }, { user_id: B, spouse_role: 'wife' }])
  })

  it('두 사람이 같은 역할을 가질 수 없다', async () => {
    expect(await errorOf(as(B, `update public.members set spouse_role = 'husband' where user_id = $1`, [B]))).toContain('members_household_spouse_role_key')
  })

  it('세 번째 사람은 참여할 수 없다', async () => {
    const [hh] = await as<{ invite_code: string }>(A, `select invite_code from public.households`)
    expect(await errorOf(as(C, `select public.join_household($1, 'C')`, [hh.invite_code]))).toContain('household_full')
  })

  it('이미 가구가 있으면 새로 만들 수 없고, 틀린 코드는 거절된다', async () => {
    expect(await errorOf(as(A, `select public.create_household('또', 'wife')`))).toContain('already_in_household')
    expect(await errorOf(as(C, `select public.create_household('C', 'boss')`))).toContain('invalid_role')
    expect(await errorOf(as(C, `select public.join_household('ZZZZZZZZ', 'C')`))).toContain('invalid_code')
  })

  it('로그인하지 않은 사용자는 함수도 테이블도 못 쓴다', async () => {
    expect(await errorOf(as(null, `select public.create_household('x', 'wife')`))).toContain('permission denied')
    expect(await errorOf(as(null, `select * from public.transactions`))).toContain('permission denied')
  })
})

describe('내역 권한', () => {
  let catId: string
  let methodId: string

  beforeAll(async () => {
    const [c] = await as<{ id: string }>(C, `select public.create_household('C', 'wife') as id`)
    hhC = c.id
    ;[{ id: catId }] = await as<{ id: string }>(A, `select id from public.categories where name = '식비'`)
    ;[{ id: methodId }] = await as<{ id: string }>(A, `select id from public.payment_methods where name = '생활비 통장'`)
  })

  it('A가 쓴 내역을 B는 보고, C는 못 본다', async () => {
    await as(A,
      `insert into public.transactions (household_id, type, occurred_on, amount, title, category_id, payment_method_id, scope)
       values ($1, 'expense', '2026-10-15', 23000, '동네치킨', $2, $3, 'shared')`, [hhA, catId, methodId])
    const seenByB = await as<{ title: string; created_by: string }>(B, `select title, created_by from public.transactions`)
    expect(seenByB).toEqual([{ title: '동네치킨', created_by: A }])
    expect(await as(C, `select * from public.transactions`)).toHaveLength(0)
  })

  it('다른 가구에는 내역을 쓸 수 없다', async () => {
    expect(hhC).not.toBe(hhA)
    const msg = await errorOf(as(C,
      `insert into public.transactions (household_id, type, occurred_on, amount, scope) values ($1, 'expense', '2026-10-15', 1000, 'shared')`, [hhA]))
    expect(msg).toContain('row-level security')
  })

  it('다른 가구의 결제수단은 연결할 수 없고, 용도는 공동·남편·아내만 된다', async () => {
    const [{ id: cMethod }] = await as<{ id: string }>(C, `select id from public.payment_methods limit 1`)
    expect(await errorOf(as(A,
      `insert into public.transactions (household_id, type, occurred_on, amount, payment_method_id, scope) values ($1, 'expense', '2026-10-15', 1000, $2, 'shared')`,
      [hhA, cMethod]))).toContain('foreign key')
    expect(await errorOf(as(A,
      `insert into public.transactions (household_id, type, occurred_on, amount, scope) values ($1, 'expense', '2026-10-15', 1000, 'member')`,
      [hhA]))).toContain('transactions_scope_check')
  })

  it('작성자와 초대 코드는 바꿀 수 없고, 가계부 이름은 바꿀 수 있다', async () => {
    expect(await errorOf(as(B, `update public.transactions set created_by = $1`, [B]))).toContain('permission denied')
    expect(await errorOf(as(B, `update public.households set invite_code = 'AAAAAAAA'`))).toContain('permission denied')
    await as(B, `update public.households set name = '우리집' where id = $1`, [hhA])
    expect(await as<{ name: string }>(A, `select name from public.households`)).toEqual([{ name: '우리집' }])
  })

  it('상대의 표시 이름은 바꿀 수 없다', async () => {
    await as(B, `update public.members set display_name = '해킹' where user_id = $1`, [A])
    const [m] = await as<{ display_name: string }>(A, `select display_name from public.members where user_id = $1`, [A])
    expect(m.display_name).toBe('나')
  })

  it('결제수단을 지우면 내역은 남고 결제수단만 비워진다', async () => {
    const [{ id: card }] = await as<{ id: string }>(A,
      `insert into public.payment_methods (household_id, name, kind, last4, owner) values ($1, '아내 카드', 'card', '5678', 'wife') returning id`,
      [hhA])
    await as(A,
      `insert into public.transactions (household_id, type, occurred_on, amount, payment_method_id, scope) values ($1, 'expense', '2026-10-14', 9600, $2, 'wife')`,
      [hhA, card])
    await as(B, `delete from public.payment_methods where id = $1`, [card])
    const rows = await as<{ payment_method_id: string | null }>(A, `select payment_method_id from public.transactions where amount = 9600`)
    expect(rows).toEqual([{ payment_method_id: null }])
  })
})

describe('스마트 입력 저장과 JWT household_id (20261015020000_smart_input)', () => {
  const claimOf = async (uid: string) =>
    (await db.query<{ hh: string | null }>(`select raw_app_meta_data->>'household_id' as hh from auth.users where id = $1`, [uid])).rows[0].hh

  it('가구 구성원의 app_metadata에 household_id가 들어간다', async () => {
    expect(await claimOf(A)).toBe(hhA)
    expect(await claimOf(B)).toBe(hhA)
    expect(await claimOf(C)).toBe(hhC)
  })

  it('내역과 품목을 한 번에 저장하고, 배우자도 품목을 본다', async () => {
    const [{ id }] = await as<{ id: string }>(A, `select public.add_transaction_with_items($1, $2, $3) as id`, [hhA,
      JSON.stringify({ type: 'expense', occurred_on: '2026-10-13', occurred_at: '18:42', amount: 12400, title: '이마트24', scope: 'shared', source: 'photo' }),
      JSON.stringify([{ name: '우유', quantity: 2, unit_price: 2800, amount: 5600 }, { name: '빵', quantity: 1, unit_price: null, amount: 6800 }])])
    const items = await as<{ name: string; amount: string; sort: number }>(B,
      `select name, amount, sort from public.transaction_items where transaction_id = $1 order by sort`, [id])
    expect(items.map((i) => [i.name, Number(i.amount), i.sort])).toEqual([['우유', 5600, 1], ['빵', 6800, 2]])
    const [tx] = await as<{ source: string; created_by: string }>(B, `select source, created_by from public.transactions where id = $1`, [id])
    expect(tx).toEqual({ source: 'photo', created_by: A })
  })

  it('다른 가구에는 저장할 수 없고, 품목이 잘못되면 내역도 남지 않는다', async () => {
    const tx = JSON.stringify({ type: 'expense', occurred_on: '2026-10-12', amount: 777, title: '실패', scope: 'shared', source: 'text' })
    expect(await errorOf(as(C, `select public.add_transaction_with_items($1, $2, '[]')`, [hhA, tx]))).toContain('row-level security')
    expect(await errorOf(as(A, `select public.add_transaction_with_items($1, $2, $3)`, [hhA, tx, JSON.stringify([{ name: '', amount: 777 }])])))
      .toContain('check constraint')
    expect(await as(A, `select * from public.transactions where amount = 777`)).toHaveLength(0)
  })

  it('로그인하지 않으면 저장 함수를 못 쓴다', async () => {
    expect(await errorOf(as(null, `select public.add_transaction_with_items($1, '{}', '[]')`, [hhA]))).toContain('permission denied')
  })
})

describe('WIF용 aud 훅 (20261015030000_wif_audience_hook)', () => {
  const hook = async (aud: unknown, user = A) => {
    await db.exec('set role supabase_auth_admin')
    try {
      const { rows } = await db.query<{ aud: unknown; sub: string }>(
        `select r->'claims'->'aud' as aud, r->'claims'->>'sub' as sub from public.custom_access_token_hook($1::jsonb) r`,
        [JSON.stringify({ user_id: user, claims: { sub: user, aud, role: 'authenticated' }, authentication_method: 'password' })])
      return rows[0]
    } finally { await db.exec('reset role') }
  }

  it('AI 허용 가구가 아니면 Anthropic 주소를 붙이지 않고, 있던 것도 뺀다 (20261015160000_ai_allowlist)', async () => {
    // 테스트 DB는 마이그레이션 때 가구가 없어서 허용 목록이 비어 있다
    expect(await hook('authenticated')).toEqual({ aud: ['authenticated'], sub: A })
    expect((await hook(['authenticated', 'https://api.anthropic.com'])).aud).toEqual(['authenticated'])
    await db.query('insert into private.ai_households (household_id) values ($1)', [hhA])
    expect((await hook('authenticated', C)).aud).toEqual(['authenticated']) // 다른 가구(C)는 여전히 안 붙는다
    // 로그인 사용자는 허용 목록을 보거나 바꿀 수 없다
    expect(await errorOf(as(C, `select * from private.ai_households`))).toContain('permission denied')
    expect(await errorOf(as(C, `insert into private.ai_households (household_id) values ($1)`, [hhC]))).toContain('permission denied')
  })

  it('기존 aud를 유지하고 Anthropic 주소를 한 번만 덧붙인다', async () => {
    expect(await hook('authenticated')).toEqual({ aud: ['authenticated', 'https://api.anthropic.com'], sub: A })
    expect((await hook(['authenticated', 'https://api.anthropic.com'])).aud).toEqual(['authenticated', 'https://api.anthropic.com'])
    expect((await hook(null)).aud).toEqual(['https://api.anthropic.com'])
  })

  it('로그인 사용자는 훅 함수를 직접 부를 수 없다', async () => {
    expect(await errorOf(as(A, `select public.custom_access_token_hook('{}'::jsonb)`))).toContain('permission denied')
  })
})

describe('고정지출·통계·정산·내보내기 (20261015040000_recurring_stats_export)', () => {
  const addRecurring = async (fields: Record<string, unknown>) => {
    const cols = Object.keys(fields)
    const [{ id }] = await as<{ id: string }>(A,
      `insert into public.recurring (household_id, ${cols.join(', ')}) values ($1, ${cols.map((_, i) => `$${i + 2}`).join(', ')}) returning id`,
      [hhA, ...Object.values(fields)])
    return id
  }
  const gen = (uid: string, today: string) =>
    as<{ n: number }>(uid, `select public.generate_recurring($1, $2) as n`, [hhA, today]).then((r) => r[0].n)
  const recurringTx = (id: string) =>
    as<{ occurred_on: string; source: string }>(A,
      `select to_char(occurred_on, 'YYYY-MM-DD') as occurred_on, source from public.transactions where recurring_id = $1 order by occurred_on`, [id])

  it('월별 합계는 가구 구성원에게만 나온다', async () => {
    const rows = await as<{ type: string; total: string; n: number }>(A,
      `select type, total, n from public.monthly_totals($1, '2026-10-01', '2026-10-31')`, [hhA])
    expect(rows.map((r) => [r.type, Number(r.total), r.n])).toEqual([['expense', 45000, 3]])
    expect(await as(C, `select * from public.monthly_totals($1, '2026-10-01', '2026-10-31')`, [hhA])).toHaveLength(0)
  })

  it('날짜가 지난 달만 자동으로 넣고, 다시 불러도 중복되지 않으며, 지운 달은 되살리지 않는다', async () => {
    const id = await addRecurring({ kind: 'fixed', title: '월세', amount: 500000, day_of_month: 25, start_month: '2026-08-01' })
    expect(await gen(A, '2026-10-15')).toBe(2)
    expect(await gen(B, '2026-10-15')).toBe(0)
    expect((await recurringTx(id)).map((t) => t.occurred_on)).toEqual(['2026-08-25', '2026-09-25'])
    await as(A, `delete from public.transactions where recurring_id = $1 and occurred_on = '2026-09-25'`, [id])
    expect(await gen(A, '2026-10-26')).toBe(1)
    expect(await recurringTx(id)).toEqual([{ occurred_on: '2026-08-25', source: 'recurring' }, { occurred_on: '2026-10-25', source: 'recurring' }])
  })

  it('31일은 짧은 달의 마지막 날로, 연간 구독은 12개월마다, 금액 미정(관리비)은 넣지 않는다', async () => {
    const monthEnd = await addRecurring({ kind: 'fixed', title: '적금', amount: 100000, day_of_month: 31, start_month: '2026-09-01' })
    const yearly = await addRecurring({ kind: 'subscription', title: '연간 구독', amount: 39000, day_of_month: 3, every_months: 12, start_month: '2026-01-01' })
    const utility = await addRecurring({ kind: 'utility', title: '관리비', day_of_month: 25, start_month: '2026-01-01' })
    await gen(A, '2026-10-26')
    expect((await recurringTx(monthEnd)).map((t) => t.occurred_on)).toEqual(['2026-09-30'])
    expect((await recurringTx(yearly)).map((t) => t.occurred_on)).toEqual(['2026-01-03'])
    expect(await recurringTx(utility)).toHaveLength(0)
  })

  it('다른 가구는 반복 내역을 보거나 대신 실행할 수 없다', async () => {
    expect(await as(C, `select * from public.recurring`)).toHaveLength(0)
    expect(await gen(C, '2026-12-31')).toBe(0)
  })

  it('정산 표와 분담 비율 칸은 정리돼 없다 (20261015190000_drop_unused)', async () => {
    expect(await errorOf(as(A, `select * from public.settlements`))).toContain('does not exist')
    expect(await errorOf(as(A, `select share_ratio from public.households`))).toContain('does not exist')
  })

  it('내보내기 주소: 구성원만 만들고, 바꾸면 이전 주소는 끊기며, 내역은 서버 함수(service role)만 읽는다', async () => {
    const [{ tok }] = await as<{ tok: string }>(A, `select public.export_token($1) as tok`, [hhA])
    expect(tok).toMatch(/^[0-9a-f]{64}$/)
    expect((await as<{ tok: string }>(B, `select public.export_token($1) as tok`, [hhA]))[0].tok).toBe(tok)
    expect(await errorOf(as(C, `select public.export_token($1)`, [hhA]))).toContain('not_member')

    const asService = async <T,>(sql: string, params: unknown[]) => {
      await db.exec('set role service_role')
      try { return (await db.query<T>(sql, params)).rows } finally { await db.exec('reset role') }
    }
    expect(await errorOf(as(null, `select * from public.export_rows_v2($1)`, [tok]))).toContain('permission denied')
    expect(await errorOf(as(A, `select * from public.export_rows_v2($1)`, [tok]))).toContain('permission denied')
    const rows = await asService<{ title: string; entered_by: string; items: string | null }>(
      `select title, entered_by, items from public.export_rows_v2($1)`, [tok])
    expect(rows.find((r) => r.title === '이마트24')).toMatchObject({ entered_by: '남편', items: '우유 x2 5600 (개당 2800), 빵 6800' })
    expect(rows.length).toBeGreaterThanOrEqual(5)

    const [{ tok: tok2 }] = await as<{ tok: string }>(A, `select public.export_token($1, true) as tok`, [hhA])
    expect(tok2).not.toBe(tok)
    expect(await asService(`select * from public.export_rows_v2($1)`, [tok])).toHaveLength(0)
    expect(await asService(`select * from public.export_rows_v2($1)`, ['short'])).toHaveLength(0)
    expect(await errorOf(as(null, `select * from private.export_tokens`))).toContain('permission denied')
  })
})

describe('품목 사진 (20261015060000_items_images_no_shared)', () => {
  it('품목 사진 경로는 자기 가구 폴더만 저장된다', async () => {
    const tx = JSON.stringify({ type: 'expense', occurred_on: '2026-10-11', amount: 15800, title: '쿠팡', scope: 'husband', source: 'photo' })
    const [{ id }] = await as<{ id: string }>(A, `select public.add_transaction_with_items($1, $2, $3) as id`, [hhA, tx, JSON.stringify([
      { name: '물티슈', quantity: 2, amount: 9800, image_path: `${hhA}/a.jpg` },
      { name: '수세미', quantity: 1, amount: 6000, image_path: `${hhC}/stolen.jpg` },
    ])])
    const items = await as<{ name: string; image_path: string | null }>(B,
      `select name, image_path from public.transaction_items where transaction_id = $1 order by sort`, [id])
    expect(items).toEqual([{ name: '물티슈', image_path: `${hhA}/a.jpg` }, { name: '수세미', image_path: null }])
  })

  it('사진 저장소: 자기 가구 폴더에만 올리고, 다른 가구 사진은 보이지도 않는다', async () => {
    await as(A, `insert into storage.objects (bucket_id, name) values ('item-images', $1)`, [`${hhA}/p1.jpg`])
    expect(await as(B, `select name from storage.objects`)).toEqual([{ name: `${hhA}/p1.jpg` }])
    expect(await as(C, `select name from storage.objects`)).toHaveLength(0)
    expect(await errorOf(as(C, `insert into storage.objects (bucket_id, name) values ('item-images', $1)`, [`${hhA}/x.jpg`])))
      .toContain('row-level security')
    expect(await errorOf(as(A, `insert into storage.objects (bucket_id, name) values ('item-images', 'not-a-uuid/x.jpg')`)))
      .toContain('row-level security')
    expect(await errorOf(as(A, `insert into storage.objects (bucket_id, name) values ('other', $1)`, [`${hhA}/x.jpg`])))
      .toContain('row-level security')
    await as(C, `delete from storage.objects`)
    expect(await as(A, `select name from storage.objects`)).toHaveLength(1)
  })
})

describe('자녀 (20261015070000_child)', () => {
  it('용도에 자녀를 쓸 수 있고, 그 밖의 값은 막힌다', async () => {
    await as(A, `insert into public.transactions (household_id, type, occurred_on, amount, title, scope) values ($1, 'expense', '2026-10-09', 32000, '학원 교재', 'child')`, [hhA])
    expect(await as(B, `select scope from public.transactions where title = '학원 교재'`)).toEqual([{ scope: 'child' }])
    expect(await errorOf(as(A, `insert into public.transactions (household_id, type, occurred_on, amount, scope) values ($1, 'expense', '2026-10-09', 1, 'dog')`, [hhA])))
      .toContain('transactions_scope_check')
    await as(A, `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month, scope) values ($1, 'fixed', '태권도', 150000, 5, '2026-11-01', 'child')`, [hhA])
  })

  it('이미 있던 가구에도 자녀 분류가 하나만 생긴다', async () => {
    const old = await freshDb([INIT, ROLES])
    await old.query(`select set_config('request.jwt.claim.sub', $1, false)`, [A])
    await old.exec('set role authenticated')
    await old.query(`select public.create_household('나', 'husband')`)
    await old.exec('reset role')
    for (const m of LEDGER.slice(2)) await old.exec(m) // INIT·ROLES 뒤의 가계부 마이그레이션 전부
    const rows = (await old.query<{ n: number }>(`select count(*)::int as n from public.categories where name = '자녀'`)).rows
    expect(rows).toEqual([{ n: 1 }])
  })
})

describe('기존 데이터 변환 (20261015010000_spouse_roles)', () => {
  it('예전 형식의 내역·결제수단이 역할 기준으로 바뀐다', async () => {
    const old = await freshDb([INIT])
    const run = async (uid: string, sql: string, params: unknown[] = []) => {
      await old.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid])
      await old.exec('set role authenticated')
      try { return (await old.query<Record<string, string>>(sql, params)).rows } finally { await old.exec('reset role') }
    }
    const [{ id: hh }] = await run(A, `select public.create_household('우리가계부') as id`)
    await run(A, `insert into public.payment_methods (household_id, name, kind, owner_type, owner_user_id) values ($1, '내 카드', 'card', 'member', $2)`, [hh, A])
    await run(A, `insert into public.transactions (household_id, type, occurred_on, amount, scope) values ($1, 'expense', '2026-10-15', 1000, 'shared')`, [hh])
    await run(A, `insert into public.transactions (household_id, type, occurred_on, amount, scope, scope_user_id) values ($1, 'expense', '2026-10-15', 2000, 'member', $2)`, [hh, A])

    await old.exec(ROLES)

    const tx = (await old.query<{ amount: string; scope: string }>(`select amount, scope from public.transactions order by amount`)).rows
    expect(tx.map((r) => [Number(r.amount), r.scope])).toEqual([[1000, 'shared'], [2000, 'shared']])
    const pm = (await old.query<{ name: string; owner: string }>(`select name, owner from public.payment_methods order by name`)).rows
    expect(pm).toEqual([{ name: '내 카드', owner: 'entered_by' }, { name: '생활비 통장', owner: 'shared' }, { name: '현금', owner: 'entered_by' }])
    const m = (await old.query<{ spouse_role: string | null }>(`select spouse_role from public.members`)).rows
    expect(m).toEqual([{ spouse_role: null }])

    await old.exec(LEDGER[2]) // 20261015020000_smart_input.sql
    const [u] = (await old.query<{ hh: string }>(`select raw_app_meta_data->>'household_id' as hh from auth.users where id = $1`, [A])).rows
    expect(u.hh).toBe(hh)
  })
})

describe('플랫폼·용량 (20261015080000_platform_units)', () => {
  it('플랫폼과 품목 용량을 저장하고, 내보내기에 개당·단위당 가격이 들어간다', async () => {
    const tx = JSON.stringify({ type: 'expense', occurred_on: '2026-10-12', amount: 31600, title: '물티슈 100매, 생수 2L', scope: 'shared', source: 'photo', platform: ' 쿠팡 ' })
    const [{ id }] = await as<{ id: string }>(A, `select public.add_transaction_with_items($1, $2, $3) as id`, [hhA, tx, JSON.stringify([
      { name: '물티슈 100매 x 10팩', quantity: 2, unit_price: 9800, amount: 19600, pack_size: 1000, pack_unit: '매' },
      { name: '생수 2L x 6병', quantity: 10, unit_price: 1200, amount: 12000, pack_size: 12000, pack_unit: 'ml' },
      { name: '쌀 10kg', quantity: 1, unit_price: 32900, amount: 32900, pack_size: 10000, pack_unit: 'g' },
      { name: '배송비', quantity: 1, amount: 0, pack_size: 0, pack_unit: '개' },
      { name: '단위만', quantity: 1, amount: 100, pack_unit: '개' },
    ])])
    expect(await as(B, `select platform from public.transactions where id = $1`, [id])).toEqual([{ platform: '쿠팡' }])
    const items = await as<{ name: string; pack_size: string | null; pack_unit: string | null }>(B,
      `select name, pack_size, pack_unit from public.transaction_items where transaction_id = $1 order by sort`, [id])
    expect(items.map((i) => [i.name, i.pack_size === null ? null : Number(i.pack_size), i.pack_unit])).toEqual([
      ['물티슈 100매 x 10팩', 1000, '매'], ['생수 2L x 6병', 12000, 'ml'], ['쌀 10kg', 10000, 'g'], ['배송비', null, null], ['단위만', null, null],
    ])
    expect(await errorOf(as(A, `insert into public.transactions (household_id, type, occurred_on, amount, scope, platform) values ($1, 'expense', '2026-10-12', 1, 'shared', '')`, [hhA])))
      .toContain('check')

    const [{ tok }] = await as<{ tok: string }>(A, `select public.export_token($1) as tok`, [hhA])
    await db.exec('set role service_role')
    try {
      const rows = (await db.query<{ platform: string | null; items: string | null }>(
        `select platform, items from public.export_rows_v2($1) where title = '물티슈 100매, 생수 2L'`, [tok])).rows
      expect(rows).toEqual([{
        platform: '쿠팡',
        items: EXPORT_ITEMS,
      }])
    } finally {
      await db.exec('reset role')
    }
  })
})

describe('관리비 고지서 (20261015110000_utility_bills)', () => {
  it('같은 가구만 보고 쓰며, 한 달에 하나, 다른 가구 내역은 연결할 수 없고, 내역을 지우면 연결만 풀린다', async () => {
    const [{ id: txA }] = await as<{ id: string }>(A,
      `insert into public.transactions (household_id, type, occurred_on, amount, title, scope) values ($1, 'expense', '2026-10-25', 254000, '관리비 (9월분)', 'shared') returning id`, [hhA])
    const charges = JSON.stringify([{ name: '일반관리비', amount: 54000, prev_month: 53000, last_year: null }])
    const usages = JSON.stringify([{ name: '전기', amount: 312, unit: 'kWh', prev_month: 280, last_year: 350 }])
    await as(A, `insert into public.utility_bills (household_id, bill_month, total, charges, usages, transaction_id) values ($1, '2026-09-01', 254000, $2, $3, $4)`,
      [hhA, charges, usages, txA])
    const rows = await as<{ total: string; usages: { name: string; amount: number }[] }>(B, `select total, usages from public.utility_bills`)
    expect(rows.map((r) => [Number(r.total), r.usages[0].name, r.usages[0].amount])).toEqual([[254000, '전기', 312]])
    expect(await as(C, `select * from public.utility_bills`)).toHaveLength(0)
    expect(await errorOf(as(null, `select * from public.utility_bills`))).toContain('permission denied')
    expect(await errorOf(as(C, `insert into public.utility_bills (household_id, bill_month, total) values ($1, '2026-08-01', 1)`, [hhA])))
      .toContain('row-level security')
    expect(await errorOf(as(B, `insert into public.utility_bills (household_id, bill_month, total) values ($1, '2026-09-01', 1)`, [hhA])))
      .toContain('duplicate key')
    expect(await errorOf(as(A, `insert into public.utility_bills (household_id, bill_month, total) values ($1, '2026-08-15', 1)`, [hhA])))
      .toContain('check')
    // 다른 가구의 내역 id로는 연결할 수 없다
    const [{ id: txC }] = await as<{ id: string }>(C,
      `insert into public.transactions (household_id, type, occurred_on, amount, scope) values ($1, 'expense', '2026-10-25', 1000, 'shared') returning id`, [hhC])
    expect(await errorOf(as(A, `insert into public.utility_bills (household_id, bill_month, total, transaction_id) values ($1, '2026-07-01', 1, $2)`, [hhA, txC])))
      .toContain('foreign key')
    await as(A, `delete from public.transactions where id = $1`, [txA])
    expect(await as(B, `select transaction_id from public.utility_bills where bill_month = '2026-09-01'`)).toEqual([{ transaction_id: null }])
  })
})

describe('기념일 (20261015130000_anniversaries)', () => {
  it('같은 가구만 보고 쓰며, 음력은 30일까지, 양력은 그 달에 있는 날만 받는다', async () => {
    await as(A, `insert into public.anniversaries (household_id, name, kind, lunar, month, day) values ($1, '어머니 생신', 'birthday', true, 8, 22)`, [hhA])
    await as(B, `insert into public.anniversaries (household_id, name, kind, month, day) values ($1, '결혼기념일', 'couple', 9, 13)`, [hhA])
    const rows = await as<{ name: string; lunar: boolean }>(A, `select name, lunar from public.anniversaries order by month`)
    expect(rows).toEqual([{ name: '어머니 생신', lunar: true }, { name: '결혼기념일', lunar: false }])
    expect(await as(C, `select * from public.anniversaries`)).toHaveLength(0)
    expect(await errorOf(as(null, `select * from public.anniversaries`))).toContain('permission denied')
    expect(await errorOf(as(C, `insert into public.anniversaries (household_id, name, month, day) values ($1, 'x', 1, 1)`, [hhA])))
      .toContain('row-level security')
    // 양력 2월 29일은 되고 30일은 안 된다, 음력 30일은 되고 31일은 안 된다
    await as(A, `insert into public.anniversaries (household_id, name, month, day) values ($1, '윤일 생일', 2, 29)`, [hhA])
    expect(await errorOf(as(A, `insert into public.anniversaries (household_id, name, month, day) values ($1, 'x', 2, 30)`, [hhA]))).toContain('check')
    expect(await errorOf(as(A, `insert into public.anniversaries (household_id, name, month, day) values ($1, 'x', 4, 31)`, [hhA]))).toContain('check')
    await as(A, `insert into public.anniversaries (household_id, name, lunar, month, day) values ($1, '그믐 생일', true, 12, 30)`, [hhA])
    expect(await errorOf(as(A, `insert into public.anniversaries (household_id, name, lunar, month, day) values ($1, 'x', true, 1, 31)`, [hhA]))).toContain('check')
    expect(await errorOf(as(A, `insert into public.anniversaries (household_id, name, kind, month, day) values ($1, 'x', 'party', 1, 1)`, [hhA]))).toContain('check')
    expect(await errorOf(as(A, `insert into public.anniversaries (household_id, name, month, day) values ($1, '  ', 1, 1)`, [hhA]))).toContain('check')
    // 배우자가 수정·삭제할 수 있다
    await as(B, `update public.anniversaries set day = 14 where name = '결혼기념일'`)
    await as(B, `delete from public.anniversaries where name = '윤일 생일'`)
    expect((await as<{ name: string; day: number }>(A, `select name, day from public.anniversaries where not lunar`)).map((r) => [r.name, r.day])).toEqual([['결혼기념일', 14]])
  })
})

describe('할부 (20261015140000_installments)', () => {
  it('남은 회차를 달마다 넣고 메모에 회차를 적으며, 할부는 개월 수와 마지막 달이 꼭 있어야 한다', async () => {
    // 10월 15일에 3개월 할부로 산 물건: 1회차는 산 날 따로 넣고, 2·3회차가 반복 항목
    const [{ id }] = await as<{ id: string }>(C,
      `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month, end_month, installment_months)
       values ($1, 'installment', '냉장고', 300000, 15, '2026-11-01', '2026-12-01', 3) returning id`, [hhC])
    await as(C, `select public.generate_recurring($1, '2027-02-20')`, [hhC])
    const rows = await as<{ d: string; amount: string; memo: string }>(C,
      `select to_char(occurred_on, 'YYYY-MM-DD') as d, amount, memo from public.transactions where recurring_id = $1 order by occurred_on`, [id])
    expect(rows.map((r) => [r.d, Number(r.amount), r.memo])).toEqual([['2026-11-15', 300000, '할부 2/3회'], ['2026-12-15', 300000, '할부 3/3회']])
    // 할부가 아닌 항목은 메모를 붙이지 않는다
    const [{ id: fixed }] = await as<{ id: string }>(C,
      `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month) values ($1, 'fixed', '보험', 50000, 1, '2027-01-01') returning id`, [hhC])
    await as(C, `select public.generate_recurring($1, '2027-01-02')`, [hhC])
    expect(await as(C, `select memo from public.transactions where recurring_id = $1`, [fixed])).toEqual([{ memo: null }])
    expect(await errorOf(as(C, `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month) values ($1, 'installment', 'x', 1, 1, '2027-01-01')`, [hhC])))
      .toContain('recurring_installment_check')
    expect(await errorOf(as(C, `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month, end_month, installment_months) values ($1, 'fixed', 'x', 1, 1, '2027-01-01', '2027-03-01', 3)`, [hhC])))
      .toContain('recurring_installment_check')
  })

  it('할부가 아닌 항목도 끝나는 달을 둘 수 있고(구독 기간 제한), 그 달까지만 넣고 메모는 붙이지 않는다', async () => {
    const [{ id }] = await as<{ id: string }>(C,
      `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month, end_month)
       values ($1, 'fixed', '취득세 할부', 120000, 10, '2026-11-01', '2027-01-01') returning id`, [hhC])
    await as(C, `select public.generate_recurring($1, '2027-04-20')`, [hhC])
    const rows = await as<{ d: string; memo: string | null }>(C,
      `select to_char(occurred_on, 'YYYY-MM-DD') as d, memo from public.transactions where recurring_id = $1 order by occurred_on`, [id])
    expect(rows).toEqual([{ d: '2026-11-10', memo: null }, { d: '2026-12-10', memo: null }, { d: '2027-01-10', memo: null }])
  })
})

describe('일정 (20261015150000_events)', () => {
  it('같은 가구만 보고 쓰며, 시간은 없어도 되고, 제목은 1~40자', async () => {
    await as(A, `insert into public.events (household_id, date, time, title) values ($1, '2026-10-20', '14:30', '치과 예약')`, [hhA])
    await as(B, `insert into public.events (household_id, date, title, memo) values ($1, '2026-10-24', '친구 결혼식', '축의금')`, [hhA])
    const rows = await as<{ d: string; t: string | null; title: string }>(B,
      `select to_char(date, 'YYYY-MM-DD') as d, to_char(time, 'HH24:MI') as t, title from public.events order by date`)
    expect(rows).toEqual([{ d: '2026-10-20', t: '14:30', title: '치과 예약' }, { d: '2026-10-24', t: null, title: '친구 결혼식' }])
    expect(await as(C, `select * from public.events`)).toHaveLength(0)
    expect(await errorOf(as(null, `select * from public.events`))).toContain('permission denied')
    expect(await errorOf(as(C, `insert into public.events (household_id, date, title) values ($1, '2026-10-20', 'x')`, [hhA]))).toContain('row-level security')
    expect(await errorOf(as(A, `insert into public.events (household_id, date, title) values ($1, '2026-10-20', ' ')`, [hhA]))).toContain('check')
    await as(B, `update public.events set time = null where title = '치과 예약'`)
    await as(A, `delete from public.events where title = '친구 결혼식'`)
    expect((await as<{ title: string; time: string | null }>(A, `select title, time from public.events`))).toEqual([{ title: '치과 예약', time: null }])
  })

  it('장소·주소·좌표(20261112000000_event_place): 좌표는 둘 다 없거나 둘 다 한국 안쪽, 구성원이 고칠 수 있다', async () => {
    await as(A, `insert into public.events (household_id, date, title, place, address, lat, lng)
      values ($1, '2026-11-11', '라세느 예약', '더그랜드롯데 서울 라세느', '서울 중구 을지로 30 본관 1층', 37.5653, 126.9810)`, [hhA])
    expect(await as(B, `select place, lat, lng from public.events where title = '라세느 예약'`))
      .toEqual([{ place: '더그랜드롯데 서울 라세느', lat: 37.5653, lng: 126.981 }])
    expect(await errorOf(as(A, `insert into public.events (household_id, date, title, lat) values ($1, '2026-11-11', 'x', 37.5)`, [hhA]))).toContain('events_coords_check')
    expect(await errorOf(as(A, `insert into public.events (household_id, date, title, lat, lng) values ($1, '2026-11-11', 'x', 126.9, 37.5)`, [hhA]))).toContain('events_coords_check')
    expect(await errorOf(as(A, `insert into public.events (household_id, date, title, place) values ($1, '2026-11-11', 'x', repeat('가', 61))`, [hhA]))).toContain('check')
    await as(B, `update public.events set address = '서울 중구 을지로 30', lat = null, lng = null where title = '라세느 예약'`)
    expect(await as(A, `select address, lat from public.events where title = '라세느 예약'`)).toEqual([{ address: '서울 중구 을지로 30', lat: null }])
    expect(await as(C, `select * from public.events where title = '라세느 예약'`)).toHaveLength(0)
  })

  it('누구 일정(20261113000000_event_scope): 기본은 함께, 남편·아내로 바꿀 수 있고 다른 값은 막는다', async () => {
    await as(A, `insert into public.events (household_id, date, title) values ($1, '2026-11-20', '회식')`, [hhA])
    expect(await as(A, `select scope from public.events where title = '회식'`)).toEqual([{ scope: 'shared' }])
    await as(B, `update public.events set scope = 'husband' where title = '회식'`)
    expect(await as(A, `select scope from public.events where title = '회식'`)).toEqual([{ scope: 'husband' }])
    expect(await errorOf(as(A, `update public.events set scope = 'friend' where title = '회식'`))).toContain('check')
  })

  it('기간·중요도(20261115000000_event_range_priority): 기본은 하루·보통·테두리, 배우자가 고칠 수 있고 잘못된 기간·값은 막는다', async () => {
    await as(A, `insert into public.events (household_id, date, title) values ($1, '2026-11-07', '가족 여행')`, [hhA])
    expect(await as(B, `select end_on, priority, effect from public.events where title = '가족 여행'`)).toEqual([{ end_on: null, priority: 'normal', effect: 'outline' }])
    await as(B, `update public.events set end_on = '2026-11-09', priority = 'must', effect = 'breathe' where title = '가족 여행'`)
    expect(await as(A, `select to_char(end_on, 'YYYY-MM-DD') as end_on, priority, effect from public.events where title = '가족 여행'`))
      .toEqual([{ end_on: '2026-11-09', priority: 'must', effect: 'breathe' }])
    // 끝나는 날이 시작보다 앞, 1년을 넘는 기간
    expect(await errorOf(as(A, `update public.events set end_on = '2026-11-06' where title = '가족 여행'`))).toContain('events_range_check')
    expect(await errorOf(as(A, `update public.events set end_on = '2027-11-09' where title = '가족 여행'`))).toContain('events_range_check')
    await as(A, `update public.events set end_on = '2027-11-08' where title = '가족 여행'`)
    // 시작 날을 끝 뒤로 옮기는 것도 막는다
    expect(await errorOf(as(A, `update public.events set date = '2027-11-09' where title = '가족 여행'`))).toContain('events_range_check')
    expect(await errorOf(as(A, `update public.events set priority = 'urgent' where title = '가족 여행'`))).toContain('check')
    expect(await errorOf(as(A, `update public.events set effect = 'sparkle' where title = '가족 여행'`))).toContain('check')
    // 앱이 달을 읽는 조건(시작이 달 끝 이전이고, 시작이나 끝이 달 처음 이후): 10월에 시작해 11월에 끝나는 일정이 11월에 들어온다
    await as(A, `insert into public.events (household_id, date, end_on, title) values ($1, '2026-10-30', '2026-11-02', '출장'), ($1, '2026-10-20', null, '지난 일정')`, [hhA])
    expect((await as<{ title: string }>(B, `select title from public.events
      where date <= '2026-11-30' and (date >= '2026-11-01' or end_on >= '2026-11-01') and title in ('출장', '지난 일정', '가족 여행') order by date`)).map((r) => r.title))
      .toEqual(['출장', '가족 여행'])
    expect(await as(C, `select * from public.events where title = '가족 여행'`)).toHaveLength(0)
  })
})

describe('새 가입 막기 (20261015170000_close_signups)', () => {
  const D = '00000000-0000-4000-8000-00000000000d'
  const E = '00000000-0000-4000-8000-00000000000e'

  it('새 사용자 행은 거절하고, 기존 사용자 행을 고치는 것(로그인 기록 등)은 된다', async () => {
    expect(await errorOf(db.query(`insert into auth.users (id, email) values ($1, 'd@x')`, [D]))).toContain('signups_closed')
    await db.query(`update auth.users set raw_app_meta_data = raw_app_meta_data where id = $1`, [A])
    expect((await db.query(`select 1 from auth.users where id = $1`, [D])).rows).toHaveLength(0)
  })

  it('가입 문은 로그인한 사용자도 익명도 보거나 열 수 없다', async () => {
    expect(await errorOf(as(A, `update private.signup_gate set open = true`))).toContain('permission denied')
    expect(await errorOf(as(A, `select * from private.signup_gate`))).toContain('permission denied')
    expect(await errorOf(as(null, `select * from private.signup_gate`))).toContain('permission denied')
  })

  it('관리자가 문을 열면 가입되고, 닫으면 다시 막힌다', async () => {
    await db.exec(`update private.signup_gate set open = true`)
    await db.query(`insert into auth.users (id, email) values ($1, 'd@x')`, [D])
    await db.exec(`update private.signup_gate set open = false`)
    expect(await errorOf(db.query(`insert into auth.users (id, email) values ($1, 'e@x')`, [E]))).toContain('signups_closed')
    await db.query(`delete from auth.users where id = $1`, [D])
  })
})

describe('내역 고치기 (20261015180000_tx_update_grants)', () => {
  const addTx = (uid: string, hh: string, title: string) =>
    as<{ id: string }>(uid,
      `insert into public.transactions (household_id, type, occurred_on, amount, title, scope) values ($1, 'expense', '2026-10-15', 1000, $2, 'shared') returning id`,
      [hh, title]).then((r) => r[0].id)
  const addRecurring = (uid: string, hh: string) =>
    as<{ id: string }>(uid,
      `insert into public.recurring (household_id, kind, title, amount, day_of_month, start_month) values ($1, 'fixed', '관리비', 200000, 25, '2026-10-01') returning id`,
      [hh]).then((r) => r[0].id)

  it('앱이 보내는 칸(플랫폼 포함)을 한 번에 고친다 — 배우자도', async () => {
    const id = await addTx(A, hhA, '고칠 내역')
    await as(B,
      `update public.transactions set type = 'expense', occurred_on = '2026-10-16', amount = 2000, title = '고친 내역',
         category_id = null, payment_method_id = null, scope = 'wife', platform = '쿠팡' where id = $1`, [id])
    expect(await as(A,
      `select to_char(occurred_on, 'YYYY-MM-DD') as d, amount::int as amount, title, scope, platform from public.transactions where id = $1`, [id]))
      .toEqual([{ d: '2026-10-16', amount: 2000, title: '고친 내역', scope: 'wife', platform: '쿠팡' }])
  })

  it('관리비 고지서를 다시 저장하면 기존 내역을 같은 가구의 고정지출에 잇는다', async () => {
    const rec = await addRecurring(A, hhA)
    const tx = await addTx(A, hhA, '관리비')
    await as(A, `update public.transactions set recurring_id = $1, recurring_month = '2026-10-01', memo = '관리비 고지서 10월분' where id = $2`, [rec, tx])
    expect(await as(B, `select recurring_id, to_char(recurring_month, 'YYYY-MM-DD') as m from public.transactions where id = $1`, [tx]))
      .toEqual([{ recurring_id: rec, m: '2026-10-01' }])
  })

  it('그래도 다른 가구의 고정지출에 잇거나, 다른 가구 내역을 고치거나, 작성자를 바꿀 수는 없다', async () => {
    const cRec = await addRecurring(C, hhC)
    const tx = await addTx(A, hhA, '남의 고정지출')
    expect(await errorOf(as(A, `update public.transactions set recurring_id = $1, recurring_month = '2026-11-01' where id = $2`, [cRec, tx])))
      .toContain('foreign key')
    await as(C, `update public.transactions set platform = '다른 가구' where id = $1`, [tx])  // RLS로 0행
    expect(await as(A, `select platform from public.transactions where id = $1`, [tx])).toEqual([{ platform: null }])
    expect(await errorOf(as(A, `update public.transactions set created_by = $1 where id = $2`, [B, tx]))).toContain('permission denied')
  })
})

describe('주유 기록 (20261031000000_fuel_fills)', () => {
  it('같은 가구만 보고 쓰며, 내역 하나에 하나, 다른 가구 내역에는 못 붙이고, 내역을 지우면 함께 지워진다', async () => {
    const [{ id: txA }] = await as<{ id: string }>(A,
      `insert into public.transactions (household_id, type, occurred_on, amount, title, scope) values ($1, 'expense', '2026-10-18', 58150, 'GS칼텍스 분당주유소', 'shared') returning id`, [hhA])
    await as(A, `insert into public.fuel_fills (household_id, transaction_id, liters, price_per_liter, fuel_type) values ($1, $2, 35.2, 1652, '휘발유')`, [hhA, txA])
    const rows = await as<{ liters: string; price_per_liter: number; fuel_type: string }>(B, `select liters, price_per_liter, fuel_type from public.fuel_fills`)
    expect(rows.map((r) => [Number(r.liters), r.price_per_liter, r.fuel_type])).toEqual([[35.2, 1652, '휘발유']])
    expect(await as(C, `select * from public.fuel_fills`)).toHaveLength(0)
    expect(await errorOf(as(null, `select * from public.fuel_fills`))).toContain('permission denied')
    expect(await errorOf(as(C, `insert into public.fuel_fills (household_id, transaction_id, liters, price_per_liter) values ($1, $2, 1, 1000)`, [hhA, txA])))
      .toContain('row-level security')
    expect(await errorOf(as(B, `insert into public.fuel_fills (household_id, transaction_id, liters, price_per_liter) values ($1, $2, 1, 1000)`, [hhA, txA])))
      .toContain('duplicate key')
    expect(await errorOf(as(A, `insert into public.fuel_fills (household_id, transaction_id, liters, price_per_liter) values ($1, gen_random_uuid(), 0, 1000)`, [hhA])))
      .toContain('check')
    // 다른 가구의 내역에는 붙일 수 없다
    const [{ id: txC }] = await as<{ id: string }>(C,
      `insert into public.transactions (household_id, type, occurred_on, amount, scope) values ($1, 'expense', '2026-10-18', 1000, 'shared') returning id`, [hhC])
    expect(await errorOf(as(A, `insert into public.fuel_fills (household_id, transaction_id, liters, price_per_liter) values ($1, $2, 1, 1000)`, [hhA, txC])))
      .toContain('foreign key')
    await as(A, `delete from public.transactions where id = $1`, [txA])
    expect(await as(B, `select * from public.fuel_fills`)).toHaveLength(0)
  })
})

describe('나눠 저장한 영수증 묶음 (20261104000000_tx_save_batch, D-027)', () => {
  const BATCH = '11111111-2222-4333-8444-555555555555'
  const tx = (title: string, amount: number, extra: Record<string, unknown> = {}) =>
    JSON.stringify({ type: 'expense', occurred_on: '2026-10-25', amount, title, scope: 'shared', source: 'photo', ...extra })

  it('저장 함수가 묶음 번호를 넣고, 같은 가구만 묶음을 보고 지운다', async () => {
    for (const [title, amount] of [['우유', 2980], ['계란', 8900]] as const) {
      await as(A, `select public.add_transaction_with_items($1, $2, '[]')`, [hhA, tx(title, amount, { save_batch: BATCH })])
    }
    await as(A, `select public.add_transaction_with_items($1, $2, '[]')`, [hhA, tx('대파', 2480)])
    const mates = await as<{ title: string }>(B, `select title from public.transactions where save_batch = $1 order by created_at, title`, [BATCH])
    expect(mates.map((m) => m.title).sort()).toEqual(['계란', '우유'])
    expect(await as(B, `select save_batch from public.transactions where title = '대파'`)).toEqual([{ save_batch: null }])
    // 다른 가구는 묶음을 못 보고 못 지운다
    expect(await as(C, `select id from public.transactions where save_batch = $1`, [BATCH])).toHaveLength(0)
    expect(await as(C, `delete from public.transactions where save_batch = $1 returning id`, [BATCH])).toHaveLength(0)
    // 배우자는 지울 수 있다(한 건 삭제와 같은 권한). 지운 수를 돌려받는다
    const ids = (await as<{ id: string }>(B, `select id from public.transactions where save_batch = $1`, [BATCH])).map((r) => r.id)
    expect(await as(B, `delete from public.transactions where id = any($1::uuid[]) returning id`, [ids])).toHaveLength(2)
  })

  it('앱은 묶음 번호를 고칠 수 없다', async () => {
    expect(await errorOf(as(A, `update public.transactions set save_batch = $1 where title = '대파'`, [BATCH]))).toContain('permission denied')
  })

  it('지난 내역: 같은 사람·날짜·결제수단·플랫폼으로 60초 안에 잇달아 저장한 사진 내역(상품 줄 1개 또는 배송비)을 한 묶음으로 본다', async () => {
    const ledgerFiles = MIGRATION_FILES.filter((f) => !isGrocery(f))
    const BATCH_FILE = '20261104000000_tx_save_batch.sql'
    const old = await freshDb(ledgerFiles.filter((f) => f < BATCH_FILE).map(readMigration))
    await old.query(`select set_config('request.jwt.claim.sub', $1, false)`, [A])
    await old.exec('set role authenticated')
    const [{ id: hh }] = (await old.query<{ id: string }>(`select public.create_household('나', 'husband') as id`)).rows
    await old.exec('reset role')
    const add = async (title: string, at: string, p: { source?: string; date?: string; platform?: string | null; items?: number } = {}) => {
      const [{ id }] = (await old.query<{ id: string }>(
        `insert into public.transactions (household_id, type, occurred_on, amount, title, scope, source, platform, created_by, created_at)
         values ($1, 'expense', $2, 1000, $3, 'shared', $4, $5, $6, $7) returning id`,
        [hh, p.date ?? '2026-10-20', title, p.source ?? 'photo', p.platform === undefined ? '쿠팡' : p.platform, A, `2026-10-20 12:${at}+09`])).rows
      for (let i = 0; i < (p.items ?? 1); i++) {
        await old.query(`insert into public.transaction_items (transaction_id, household_id, name, amount) values ($1, $2, $3, 1000)`, [id, hh, `${title}${i}`])
      }
    }
    await add('사과식초', '00:00'); await add('간장', '00:05'); await add('배송비', '00:20', { items: 0 })
    await add('한 묶음 영수증', '00:25', { items: 3 }) // 한 내역으로 저장한 영수증은 끼지 않는다
    await add('통후추', '03:20'); await add('소금', '03:30') // 3분 뒤 따로 저장한 다른 묶음
    await add('혼자', '08:20') // 한 건
    await add('손으로 넣음', '00:06', { source: 'manual' })
    await add('다른 날', '00:07', { date: '2026-10-19' })
    await add('매장', '00:08', { platform: null })
    // 품목 줄 없는 영수증 여러 장(식당·편의점)을 한 번에 저장한 것은 묶지 않는다
    await add('광동반점', '05:00', { platform: null, items: 0 }); await add('벽제 설렁탕', '05:01', { platform: null, items: 0 })
    await old.exec(readMigration(BATCH_FILE))
    const rows = (await old.query<{ title: string; save_batch: string | null }>(`select title, save_batch from public.transactions order by created_at, title`)).rows
    const of = (t: string) => rows.find((r) => r.title === t)!.save_batch
    expect(of('사과식초')).not.toBeNull()
    expect([of('간장'), of('배송비')]).toEqual([of('사과식초'), of('사과식초')])
    expect(of('통후추')).not.toBeNull()
    expect(of('소금')).toBe(of('통후추'))
    expect(of('통후추')).not.toBe(of('사과식초'))
    for (const t of ['한 묶음 영수증', '혼자', '손으로 넣음', '다른 날', '매장', '광동반점', '벽제 설렁탕']) expect(of(t)).toBeNull()
  })
})

describe('가게 이름 칸 (20261105000000_tx_merchant)', () => {
  it('저장 함수가 가게 이름을 남기고(빈 말은 null), 앱은 그 칸을 고칠 수 없다. 가게 이름 없이 불러도 된다', async () => {
    const save = (tx: Record<string, unknown>) => as<{ id: string }>(A, `select public.add_transaction_with_items($1, $2, $3) as id`, [hhA,
      JSON.stringify({ type: 'expense', occurred_on: '2026-10-14', amount: 3980, scope: 'shared', source: 'photo', ...tx }),
      JSON.stringify([{ name: '국산 콩나물 300g', amount: 3980 }])])
    const [{ id }] = await save({ title: '국산 콩나물 300g', merchant: ' 이마트 분당점 ' })
    const [{ id: blank }] = await save({ title: '깐마늘', merchant: '  ' })
    const [{ id: none }] = await save({ title: '대파' })
    const rows = await as<{ id: string; merchant: string | null }>(B, `select id, merchant from public.transactions where id = any($1)`, [[id, blank, none]])
    expect(Object.fromEntries(rows.map((r) => [r.id, r.merchant]))).toEqual({ [id]: '이마트 분당점', [blank]: null, [none]: null })
    expect(await errorOf(as(A, `update public.transactions set merchant = '홈플러스' where id = $1`, [id]))).toContain('permission denied')
    expect(await errorOf(as(A, `insert into public.transactions (household_id, type, occurred_on, amount, scope, merchant) values ($1, 'expense', '2026-10-14', 1, 'shared', $2)`,
      [hhA, 'x'.repeat(61)]))).toContain('check')
  })
})

describe('기념일 반복·카테고리 (20261105010000_anniv_repeat_category)', () => {
  it('N개월마다·N년마다는 시작 해가 있어야 하고, 매달 반복은 양력만. 카테고리는 12자까지', async () => {
    const add = (cols: string, vals: string) => as(A, `insert into public.anniversaries (household_id, name, month, day, ${cols}) values ($1, 'x', 3, 10, ${vals})`, [hhA])
    await add('repeat_unit, repeat_every, start_year, category', `'month', 1, 2026, '용돈'`)
    await add('repeat_unit, repeat_every, start_year', `'year', 2, 2026`)
    expect(await errorOf(add('repeat_unit, repeat_every', `'year', 2`))).toContain('check')
    expect(await errorOf(add('repeat_unit', `'month'`))).toContain('check')
    expect(await errorOf(add('repeat_unit, start_year, lunar', `'month', 2026, true`))).toContain('check')
    expect(await errorOf(add('repeat_unit, start_year', `'week', 2026`))).toContain('check')
    expect(await errorOf(add('repeat_every, start_year', `0, 2026`))).toContain('check')
    expect(await errorOf(add('category', `'열세 글자가 넘는 카테고리 이름'`))).toContain('check')
    const [row] = await as<{ repeat_unit: string; repeat_every: number; category: string | null }>(A,
      `select repeat_unit, repeat_every, category from public.anniversaries where name = '어머니 생신'`)
    expect(row).toEqual({ repeat_unit: 'year', repeat_every: 1, category: null })
  })

  it('기존 기념일은 종류로 카테고리를 채운다: 생일·기념일·추모, 그 밖은 없음', async () => {
    const files = MIGRATION_FILES.filter((f) => !isGrocery(f))
    const before = files.filter((f) => f < '20261105010000').map(readMigration)
    const old = await freshDb(before)
    await old.query(`select set_config('request.jwt.claim.sub', $1, false)`, [A])
    await old.exec('set role authenticated')
    const [{ id: hh }] = (await old.query<{ id: string }>(`select public.create_household('나', 'husband') as id`)).rows
    for (const [name, kind] of [['엄마 생신', 'birthday'], ['결혼기념일', 'couple'], ['할머니 기일', 'memorial'], ['이사한 날', 'other']]) {
      await old.query(`insert into public.anniversaries (household_id, name, kind, month, day) values ($1, $2, $3, 5, 5)`, [hh, name, kind])
    }
    await old.exec('reset role')
    await old.exec(readMigration('20261105010000_anniv_repeat_category.sql'))
    const rows = (await old.query<{ name: string; category: string | null }>(`select name, category from public.anniversaries order by name`)).rows
    expect(rows).toEqual([
      { name: '결혼기념일', category: '기념일' }, { name: '엄마 생신', category: '생일' }, { name: '이사한 날', category: null }, { name: '할머니 기일', category: '추모' },
    ])
  })
})

describe('영수증 사진 (20261114000000_receipt_images)', () => {
  it('저장소: 비공개 JPEG 버킷이 있고, 자기 가구 폴더에만 올리고 보고 지운다', async () => {
    // 버킷 표는 앱이 읽지 않는다(서버 설정). 관리자 권한으로 확인한다
    const { rows: [bucket] } = await db.query<{ public: boolean; allowed_mime_types: string[] }>(`select public, allowed_mime_types from storage.buckets where id = 'receipt-images'`)
    expect(bucket).toEqual({ public: false, allowed_mime_types: ['image/jpeg'] })
    const mine = `${hhA}/11111111-1111-4111-8111-111111111111`
    await as(A, `insert into storage.objects (bucket_id, name) values ('receipt-images', $1), ('receipt-images', $2)`, [`${mine}/1.jpg`, `${mine}/2.jpg`])
    expect(await as(B, `select name from storage.objects where bucket_id = 'receipt-images' order by name`)).toEqual([{ name: `${mine}/1.jpg` }, { name: `${mine}/2.jpg` }])
    expect(await as(C, `select name from storage.objects where bucket_id = 'receipt-images'`)).toHaveLength(0)
    expect(await errorOf(as(C, `insert into storage.objects (bucket_id, name) values ('receipt-images', $1)`, [`${mine}/3.jpg`]))).toContain('row-level security')
    expect(await errorOf(as(A, `insert into storage.objects (bucket_id, name) values ('receipt-images', $1)`, [`${hhC}/x/1.jpg`]))).toContain('row-level security')
    await as(C, `delete from storage.objects where bucket_id = 'receipt-images'`)
    expect(await as(A, `select name from storage.objects where bucket_id = 'receipt-images'`)).toHaveLength(2)
    await as(B, `delete from storage.objects where bucket_id = 'receipt-images' and name like $1`, [`${mine}/%`])
    expect(await as(A, `select name from storage.objects where bucket_id = 'receipt-images'`)).toHaveLength(0)
  })

  it('구성원은 내역의 receipt_path를 적고 비울 수 있고, 다른 가구는 못 바꾸며, 긴 경로는 막힌다', async () => {
    const [{ id }] = await as<{ id: string }>(A, `select id from public.transactions where household_id = $1 order by created_at, id limit 1`, [hhA])
    const folder = `${hhA}/${id}`
    await as(B, `update public.transactions set receipt_path = $2 where id = $1`, [id, folder])
    expect(await as(A, `select receipt_path from public.transactions where id = $1`, [id])).toEqual([{ receipt_path: folder }])
    // C는 RLS에 걸러져 아무 줄도 바꾸지 못한다(오류 없이 0건)
    await as(C, `update public.transactions set receipt_path = null where id = $1`, [id])
    expect(await as(A, `select receipt_path from public.transactions where id = $1`, [id])).toEqual([{ receipt_path: folder }])
    expect(await errorOf(as(A, `update public.transactions set receipt_path = $2 where id = $1`, [id, 'x'.repeat(201)]))).toContain('transactions_receipt_path_check')
    // 같은 폴더를 가리키는 내역을 한 문장으로 비운다(나눠 저장한 내역이 함께 쓰는 사진을 지울 때)
    await as(A, `update public.transactions set receipt_path = null where receipt_path = $1`, [folder])
    expect(await as(B, `select receipt_path from public.transactions where id = $1`, [id])).toEqual([{ receipt_path: null }])
  })
})

describe('내역과 품목을 함께 저장', () => {
  it('품목 검사가 실패하면 앞서 한 수정과 삭제도 되돌리고, 성공 후 옛 버전의 재시도는 거절한다', async () => {
    const [tx] = await as<{ id: string; updated_at: string }>(A, `
      insert into public.transactions (household_id, type, occurred_on, amount, title, scope)
      values ($1, 'expense', '2026-11-06', 4000, '마트', 'shared')
      returning id, updated_at::text`, [hhA])
    const [keep, remove] = await as<{ id: string }>(A, `
      insert into public.transaction_items (transaction_id, household_id, name, amount, image_path)
      values ($1, $2, '우유', 3000, null), ($1, $2, '계란', 1000, $2 || '/egg.jpg') returning id`, [tx.id, hhA])
    const save = (user: string | null, name: string) => as<{ paths: string[] }>(user,
      'select public.edit_transaction_with_items($1, $2, $3, $4, $5, $6) as paths', [
        tx.id, tx.updated_at,
        JSON.stringify({ type: 'expense', occurred_on: '2026-11-06', amount: 5000, title: '마트 수정', scope: 'shared' }),
        [remove.id], JSON.stringify([{ id: keep.id, patch: { amount: 4000 } }]),
        JSON.stringify([{ name, amount: 1000, quantity: 1, sort: 1 }]),
      ])
    expect(await errorOf(save(null, '두유'))).toContain('permission denied')
    expect(await errorOf(save(C, '두유'))).toContain('transaction_edit_conflict')
    expect(await errorOf(save(B, ''))).toContain('check constraint')
    expect(await as(A, 'select amount::int, title from public.transactions where id = $1', [tx.id]))
      .toEqual([{ amount: 4000, title: '마트' }])
    expect(await as(A, 'select name, amount::int from public.transaction_items where transaction_id = $1 order by name', [tx.id]))
      .toEqual([{ name: '계란', amount: 1000 }, { name: '우유', amount: 3000 }])

    expect(await save(B, '두유')).toEqual([{ paths: [`${hhA}/egg.jpg`] }])
    expect(await errorOf(save(A, '두유'))).toContain('transaction_edit_conflict')
    expect(await as(A, 'select amount::int, title from public.transactions where id = $1', [tx.id]))
      .toEqual([{ amount: 5000, title: '마트 수정' }])
    expect(await as(A, 'select name, amount::int from public.transaction_items where transaction_id = $1 order by name', [tx.id]))
      .toEqual([{ name: '두유', amount: 1000 }, { name: '우유', amount: 4000 }])
  })

  it('사진 지우기 뒤에는 돌려받은 updated_at으로 저장되고, 시트를 열 때의 값은 충돌한다', async () => {
    const [tx] = await as<{ id: string }>(A, `
      insert into public.transactions (household_id, type, occurred_on, amount, title, scope)
      values ($1, 'expense', '2026-11-07', 4000, '마트', 'shared') returning id`, [hhA])
    const [opened] = await as<{ updated_at: string }>(A, `
      update public.transactions set receipt_path = $1 || '/r1' where id = $2 returning updated_at::text`, [hhA, tx.id])
    // PGlite의 now()는 밀리초까지만 잰다. 두 수정이 같은 밀리초에 끝나면 updated_at이 같아 충돌을 잴 수 없으므로 조금 기다린다.
    await new Promise((r) => setTimeout(r, 5))
    const [cleared] = await as<{ id: string; updated_at: string }>(A, `
      update public.transactions set receipt_path = null where receipt_path = $1 || '/r1' returning id, updated_at::text`, [hhA])
    expect(cleared.id).toBe(tx.id)
    const save = (updatedAt: string) => as(A, 'select public.edit_transaction_with_items($1, $2, $3, $4, $5, $6)', [
      tx.id, updatedAt, JSON.stringify({ type: 'expense', occurred_on: '2026-11-07', amount: 5000, title: '마트 수정', scope: 'shared' }), [], '[]', '[]',
    ])
    expect(await errorOf(save(opened.updated_at))).toContain('transaction_edit_conflict')
    await save(cleared.updated_at)
    expect(await as(A, 'select amount::int from public.transactions where id = $1', [tx.id])).toEqual([{ amount: 5000 }])
  })
})

describe('가구 일정·할 일·결제', () => {
  it('다른 가구는 회차를 건너뛸 수 없고 같은 날을 두 번 빼도 한 번만 남는다', async () => {
    const [{ id }] = await as<{ id: string }>(A, `insert into public.events(household_id, date, title, repeat_weeks)
      values ($1, '2026-11-06', '매주 운동', 1) returning id`, [hhA])
    const skip = (user: string, day: string) => as(user, 'select public.skip_event_occurrence($1,$2)', [id, day])
    expect(await errorOf(skip(C, '2026-11-13'))).toContain('event_occurrence_missing')
    expect(await errorOf(skip(A, '2026-11-14'))).toContain('event_occurrence_missing')
    await skip(B, '2026-11-13')
    await skip(A, '2026-11-13')
    expect(await as(B, 'select cardinality(skipped_on) as n, skipped_on[1]::text as day from public.events where id=$1', [id]))
      .toEqual([{ n: 1, day: '2026-11-13' }])
  })
  it('할 일을 완료한 사람을 남기고 다른 가구의 담당자나 조회를 거절한다', async () => {
    const sql = `insert into public.household_tasks(household_id,title,due_on,assignee_id)
      values ($1,'예약 확인','2026-11-19',$2) returning id`
    expect(await errorOf(as(A, sql, [hhA, C]))).toContain('foreign key')
    const [{ id }] = await as<{ id: string }>(A, sql, [hhA, B])
    await as(B, "update public.household_tasks set completed_at=now() where id=$1", [id])
    expect(await as(A, 'select completed_by from public.household_tasks where id=$1', [id])).toEqual([{ completed_by: B }])
    expect(await as(C, 'select id from public.household_tasks where id=$1', [id])).toEqual([])
  })
  it('일정의 결제는 같은 가구 내역만 잇고 원래 결제를 지우면 연결만 풀린다', async () => {
    const [{ id: event }] = await as<{ id: string }>(A, "insert into public.events(household_id,date,title) values ($1,'2026-11-21','숙소') returning id", [hhA])
    const tx = (user: string, hh: string) => as<{ id: string }>(user,
      "insert into public.transactions(household_id,type,occurred_on,amount,title,scope) values ($1,'expense','2026-11-06',20000,'숙소 예약금','shared') returning id", [hh])
    const [{ id: other }] = await tx(C, hhC)
    const [{ id: own }] = await tx(A, hhA)
    const sql = `insert into public.event_payments(household_id,event_id,title,amount,transaction_id,due_on)
      values ($1,$2,'예약금',20000,$3,'2026-11-20') returning id`
    expect(await errorOf(as(A, sql, [hhA, event, other]))).toContain('foreign key')
    const [{ id }] = await as<{ id: string }>(A, sql, [hhA, event, own])
    expect(await as(C, 'select id from public.event_payments where id=$1', [id])).toEqual([])
    await as(B, 'delete from public.transactions where id=$1', [own])
    expect(await as(B, 'select transaction_id,due_on::text from public.event_payments where id=$1', [id]))
      .toEqual([{ transaction_id: null, due_on: '2026-11-20' }])
  })
})
