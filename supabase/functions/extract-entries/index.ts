// 카드 문자·알림톡 텍스트 또는 영수증·캡처 사진에서 가계부 내역을 뽑는 Edge Function.
// 일정·예약 캡처에서 달력 일정을 뽑는 일(kind: 'event', D-039)도 맡는다.
//
// Claude API 인증은 Workload Identity Federation(WIF)을 쓴다: 로그인한 사용자의 Supabase JWT를
// Anthropic 토큰 엔드포인트에서 짧게 사는 액세스 토큰으로 교환하므로 저장해 둘 API 키가 없다.
// WIF 설정이 없고 ANTHROPIC_API_KEY만 있으면 API 키로 동작한다.
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { oidcFederationProvider } from '@anthropic-ai/sdk/lib/credentials/oidc-federation'
import { WorkloadIdentityError } from '@anthropic-ai/sdk/lib/credentials/types'
import { createClient } from '@supabase/supabase-js'
import {
  BILL_PROMPT, BillSchema, buildBillText, buildUserText, checkBill, checkEntries, IMAGE_MEDIA_TYPES,
  MAX_IMAGE_BASE64_CHARS, MAX_IMAGES, MAX_TEXT_CHARS, MAX_TOTAL_IMAGE_CHARS, mismatchNotes, preferRetry, ResultSchema, SYSTEM_PROMPT, type CheckedEntry,
  type ImageSize,
} from './extract.ts'
import { checkEvents } from './eventCheck.ts'
import { geocodePlace } from './geocode.ts'
import { buildEventPasteText, buildEventText, EVENT_IMAGES_MAX, EVENT_PROMPT, EventResultSchema } from './events.ts'
import { WIF } from './wif-config.ts'

// 모델은 코드에서만 정한다 (Secrets로 바뀌지 않게)
// 문자(카드 승인 문자·알림톡·입금 알림 붙여넣기): Sonnet 5.6 medium(사용자 지시 2026-12-22, D-068. 그 전에는 Sonnet 5.5 low)
const PRIMARY_MODEL = 'claude-sonnet-5-6'
// 영수증 사진: Sonnet 5.6(사용자 지시 2026-12-22, D-068. D-051에서는 5.5). Haiku는 긴 영수증의 상품명을 자주 틀리고(추황배→주꾸미), 상품별 할인을 한 줄로 뭉쳐도 합계 검사를 통과해 다시 읽기가 돌지 않았다
const RECEIPT_MODEL = 'claude-sonnet-5-6'
// 쇼핑 주문 캡처: 상품 사진 위치(픽셀 좌표)가 필요해 고해상도 이미지를 지원하는 Sonnet을 쓴다(5.6, D-068)
const SHOP_MODEL = 'claude-sonnet-5-6'
// 관리비 고지서: 작은 글씨의 표를 정확히 읽어야 해서 Sonnet(5.6, D-068)
const BILL_MODEL = 'claude-sonnet-5-6'
// 일정·예약 캡처와 문자: Sonnet 5.6 medium(사용자 지시 2026-12-22, D-068. D-039에서는 Haiku 5.5 low)
const EVENT_MODEL = 'claude-sonnet-5-6'

// Edge Function 시간 제한(무료 요금제 150초)보다 먼저 스스로 멈춘다. 플랫폼이 끊으면 CORS 없는 응답이 가서 앱에는 원인 모를 오류로 보인다.
// 마감은 요청 시작부터 잰다(SDK의 한 번 재시도까지 포함). 합계가 안 맞을 때 다시 읽기는 남은 시간이 넉넉할 때만 한다.
const DEADLINE_MS = 140_000
const RETRY_MIN_LEFT_MS = 60_000
// 생각한 분량도 이 한도에 들어간다. 모자라면 답이 비거나 잘린다. SDK는 스트리밍 없이 21,333까지만 받는다
const MAX_TOKENS = 16_000
// Sonnet 5.6은 답이 스키마에 끝내 안 맞으면 200에 이 stop_reason으로 멈춘다(SDK 0.132.1 타입에는 아직 없음). 그 답은 버린다
const schemaFailed = (stop: string | null) => stop === 'schema_enforcement_failed'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

function fail(code: string, message: string, status: number) {
  return json({ error: { code, message } }, status)
}

// 사용자별 Anthropic 클라이언트. SDK가 교환한 토큰을 만료 직전까지 재사용하고,
// 다시 교환할 때는 그 사용자의 가장 최근 JWT를 쓴다.
const clients = new Map<string, { client: Anthropic; jwt: string }>()

const ruleId = Deno.env.get('ANTHROPIC_FEDERATION_RULE_ID') || WIF.federationRuleId
const orgId = Deno.env.get('ANTHROPIC_ORGANIZATION_ID') || WIF.organizationId
const serviceAccountId = Deno.env.get('ANTHROPIC_SERVICE_ACCOUNT_ID') || WIF.serviceAccountId
const workspaceId = Deno.env.get('ANTHROPIC_WORKSPACE_ID') || WIF.workspaceId || undefined
const useWif = Boolean(ruleId && orgId && serviceAccountId)

function anthropicFor(userId: string, jwt: string): Anthropic | null {
  if (ruleId && orgId && serviceAccountId) {
    const hit = clients.get(userId)
    if (hit) { hit.jwt = jwt; return hit.client }
    const entry = { jwt, client: null as unknown as Anthropic }
    entry.client = new Anthropic({
      credentials: oidcFederationProvider({
        identityTokenProvider: () => entry.jwt,
        federationRuleId: ruleId,
        organizationId: orgId,
        serviceAccountId,
        workspaceId,
        baseURL: 'https://api.anthropic.com',
        fetch,
      }),
      maxRetries: 1,
    })
    clients.set(userId, entry)
    return entry.client
  }
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  return apiKey ? new Anthropic({ apiKey, maxRetries: 1 }) : null
}

type MediaType = (typeof IMAGE_MEDIA_TYPES)[number]
type Img = { media_type: MediaType; data: string; width: number; height: number }
type Input =
  | { kind: 'text'; text: string; today: string }
  | { kind: 'image'; images: Img[]; mode: 'receipt' | 'shop' | 'bill'; today: string }
  // 새 kind로 둔다: 이 기능 전의 서버는 모르는 kind를 거절해(400) 영수증으로 잘못 읽지 않는다.
  // 일정은 캡처(images) 또는 붙여넣은 문자(text, D-046) 하나
  | { kind: 'event'; images: Img[]; text: null; today: string }
  | { kind: 'event'; images: []; text: string; today: string }

function parseImage(v: unknown): Img | string {
  const img = v as Record<string, unknown> | undefined
  const mediaType = img?.media_type
  const data = img?.data
  if (typeof data !== 'string' || !IMAGE_MEDIA_TYPES.includes(mediaType as never)) return '사진 형식이 잘못됐어요.'
  if (data.length > MAX_IMAGE_BASE64_CHARS) return '사진이 너무 커요.'
  const width = Number(img?.width) || 0
  const height = Number(img?.height) || 0
  return { media_type: mediaType as MediaType, data, width, height }
}

function parseInput(body: unknown): Input | string {
  if (!body || typeof body !== 'object') return '요청 형식이 잘못됐어요.'
  const b = body as Record<string, unknown>
  const today = typeof b.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.today)
    ? b.today
    : new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10) // 한국 시간
  if (b.kind === 'text') {
    const text = typeof b.text === 'string' ? b.text.trim() : ''
    if (!text) return '붙여넣은 내용이 없어요.'
    if (text.length > MAX_TEXT_CHARS) return `한 번에 ${MAX_TEXT_CHARS.toLocaleString()}자까지 보낼 수 있어요.`
    return { kind: 'text', text, today }
  }
  // 일정 문자 붙여넣기(D-046): 사진 없이 글만
  if (b.kind === 'event' && typeof b.text === 'string') {
    const text = b.text.trim()
    if (!text) return '붙여넣은 내용이 없어요.'
    if (text.length > MAX_TEXT_CHARS) return `한 번에 ${MAX_TEXT_CHARS.toLocaleString()}자까지 보낼 수 있어요.`
    return { kind: 'event', images: [], text, today }
  }
  if (b.kind === 'image' || b.kind === 'event') {
    const raw = Array.isArray(b.images) ? b.images : b.image ? [b.image] : []
    const max = b.kind === 'event' ? EVENT_IMAGES_MAX : MAX_IMAGES
    if (!raw.length) return '사진이 없어요.'
    if (raw.length > max) return `사진은 한 번에 ${max}장까지 보낼 수 있어요.`
    const images: Img[] = []
    for (const r of raw) {
      const img = parseImage(r)
      if (typeof img === 'string') return img
      images.push(img)
    }
    if (images.reduce((s, i) => s + i.data.length, 0) > MAX_TOTAL_IMAGE_CHARS) return '사진이 너무 커요. 장수를 줄여 주세요.'
    if (b.kind === 'event') return { kind: 'event', images, text: null, today }
    return { kind: 'image', images, mode: b.mode === 'shop' || b.mode === 'bill' ? b.mode : 'receipt', today }
  }
  return '요청 형식이 잘못됐어요.'
}

async function extract(client: Anthropic, model: string, input: Exclude<Input, { kind: 'event' }>, categories: string[], signal: AbortSignal, recheck?: string[]) {
  const sizes: ImageSize[] = input.kind === 'image' ? input.images.map(({ width, height }) => ({ width, height })) : []
  const shop = input.kind === 'image' && input.mode === 'shop'
  const userText = buildUserText({
    kind: input.kind, today: input.today, categories, text: input.kind === 'text' ? input.text : undefined,
    images: sizes, shop, recheck,
  })
  const content: Anthropic.ContentBlockParam[] = input.kind === 'image'
    ? [...input.images.map((im): Anthropic.ContentBlockParam => ({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } })),
       { type: 'text', text: userText }]
    : [{ type: 'text', text: userText }]
  const res = await client.messages.parse({
    model,
    max_tokens: MAX_TOKENS,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content }],
    // 사진(영수증·쇼핑 캡처)은 high: 합계 블록까지 읽고 할인·부가세를 맞춰 보게 한다(medium에서는 영수증 세 장에 출력 1,755토큰으로 거의 따져 보지 않았다).
    // 붙여넣은 글은 medium. 다시 읽기는 둘 다 한 단계 더 깊게
    output_config: {
      effort: input.kind === 'image' ? (recheck ? 'xhigh' : 'high') : (recheck ? 'high' : 'medium'),
      format: zodOutputFormat(ResultSchema),
    },
  }, { signal })
  if (res.stop_reason === 'refusal') return { refused: true as const, usage: res.usage }
  if (!res.parsed_output || schemaFailed(res.stop_reason)) throw new Error(`no_parsed_output (stop_reason=${res.stop_reason})`)
  // 실제로 응답한 모델 (요청한 이름과 다르면 로그로 알 수 있게)
  console.log('extract_ok', model, '->', res.model, res.usage.input_tokens, res.usage.output_tokens)
  return { refused: false as const, result: res.parsed_output, entries: checkEntries(res.parsed_output, sizes, input.kind === 'image'), usage: res.usage, model: res.model }
}

function imageBlocks(images: Img[]): Anthropic.ContentBlockParam[] {
  return images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } }))
}

async function extractEvents(client: Anthropic, input: Extract<Input, { kind: 'event' }>, signal: AbortSignal) {
  const res = await client.messages.parse({
    model: EVENT_MODEL,
    max_tokens: MAX_TOKENS,
    system: EVENT_PROMPT,
    messages: [{ role: 'user', content: input.text !== null
      ? [{ type: 'text', text: buildEventPasteText(input.text, input.today) }]
      : [...imageBlocks(input.images), { type: 'text', text: buildEventText(input.images.length) }] }],
    output_config: { effort: 'medium', format: zodOutputFormat(EventResultSchema) },
  }, { signal })
  if (res.stop_reason === 'refusal') return null
  if (!res.parsed_output || schemaFailed(res.stop_reason)) throw new Error(`no_parsed_output (stop_reason=${res.stop_reason})`)
  console.log('event_ok', EVENT_MODEL, '->', res.model, res.usage.input_tokens, res.usage.output_tokens)
  const events = checkEvents(res.parsed_output.events, input.today, input.images.length)
  // 장소 좌표(D-041): 키가 있을 때만 카카오 로컬로 찾는다. 못 찾으면 좌표 없이(앱은 네이버 지도 검색을 연다)
  const kakaoKey = Deno.env.get('KAKAO_REST_API_KEY')
  if (kakaoKey) {
    await Promise.all(events.map(async (e) => {
      const c = await geocodePlace(e.place ?? null, e.address ?? null, kakaoKey, fetch)
      if (c) { e.lat = c.lat; e.lng = c.lng }
    }))
  }
  return { events, note: res.parsed_output.note, model: res.model }
}

async function extractBill(client: Anthropic, input: Extract<Input, { kind: 'image' }>, signal: AbortSignal) {
  const res = await client.messages.parse({
    model: BILL_MODEL,
    max_tokens: MAX_TOKENS,
    system: BILL_PROMPT,
    messages: [{ role: 'user', content: [...imageBlocks(input.images), { type: 'text', text: buildBillText(input.today, input.images.length) }] }],
    output_config: { effort: 'high', format: zodOutputFormat(BillSchema) },
  }, { signal })
  if (res.stop_reason === 'refusal') return null
  if (!res.parsed_output || schemaFailed(res.stop_reason)) throw new Error(`no_parsed_output (stop_reason=${res.stop_reason})`)
  console.log('bill_ok', BILL_MODEL, '->', res.model, res.usage.input_tokens, res.usage.output_tokens)
  return { bill: checkBill(res.parsed_output), model: res.model, usage: res.usage }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('method_not_allowed', 'POST만 받아요.', 405)
  const started = Date.now()
  const left = () => DEADLINE_MS - (Date.now() - started)

  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (!jwt) return fail('unauthorized', '로그인이 필요해요.', 401)

  const publishable = (() => {
    try { return JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}').default as string | undefined } catch { return undefined }
  })() ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, publishable, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(jwt)
  const userId = claimsData?.claims?.sub
  if (claimsError || !userId) return fail('unauthorized', '로그인이 만료됐어요. 다시 로그인해 주세요.', 401)
  // Anthropic WIF는 비대칭 서명(RS*/ES*/PS*) JWT만 받는다
  if (useWif && !/^(RS|ES|PS)/.test(String(claimsData?.header?.alg ?? ''))) {
    console.error('wif_unsupported_jwt_alg', claimsData?.header?.alg)
    return fail('wif_unsupported_jwt', 'Supabase 로그인 토큰 서명 방식이 WIF와 맞지 않아요 (JWT Keys를 비대칭 키로 바꿔야 해요).', 500)
  }
  // Anthropic은 aud에 https://api.anthropic.com이 있는 토큰만 받는다 (custom_access_token_hook이 덧붙임)
  const aud = claimsData?.claims?.aud
  if (useWif && !(Array.isArray(aud) ? aud : [aud]).includes('https://api.anthropic.com')) {
    console.error('wif_aud_missing', aud)
    return fail('wif_aud_missing', '로그인 토큰에 Anthropic 대상(aud)이 없어요. Supabase Auth Hook을 켠 뒤 다시 로그인해 주세요.', 500)
  }

  const input = parseInput(await req.json().catch(() => null))
  if (typeof input === 'string') return fail('bad_request', input, 400)

  // RLS로 본인 가구만 보인다
  const { data: member } = await supabase.from('members').select('household_id').eq('user_id', userId).maybeSingle()
  if (!member) return fail('no_household', '가계부에 참여한 뒤 쓸 수 있어요.', 403)

  const client = anthropicFor(userId, jwt)
  if (!client) return fail('ai_not_configured', 'AI 연결 설정이 아직 안 됐어요.', 503)

  const signal = AbortSignal.timeout(Math.max(1_000, left()))
  try {
    if (input.kind === 'event') {
      const out = await extractEvents(client, input, signal)
      if (!out) return fail('refused', input.text !== null ? '이 내용은 읽을 수 없어요. 직접 넣어 주세요.' : '이 사진은 읽을 수 없어요. 직접 넣어 주세요.', 422)
      return json(out)
    }
    if (input.kind === 'image' && input.mode === 'bill') {
      const out = await extractBill(client, input, signal)
      if (!out) return fail('refused', '이 사진은 읽을 수 없어요. 직접 입력해 주세요.', 422)
      return json(out)
    }
    // 분류 목록은 내역을 뽑을 때만 쓴다
    const { data: cats } = await supabase.from('categories').select('name, type').eq('archived', false).order('sort')
    const categories = [...new Set((cats ?? []).map((c) => c.name as string))]
    const first = input.kind === 'image' ? (input.mode === 'shop' ? SHOP_MODEL : RECEIPT_MODEL) : PRIMARY_MODEL
    let out = await extract(client, first, input, categories, signal)
    // 품목 합계가 결제 금액과 안 맞으면 같은 모델로 한 번 더 읽는다: 어디가 얼마나 안 맞는지 알려 주고 더 깊게 따져 보게 한다.
    // 남은 시간이 짧거나 다시 읽기가 실패·마감에 걸리면 첫 결과를 보낸다(합계가 안 맞는다는 확인 문장은 그대로 붙는다)
    const recheck = out.refused ? [] : mismatchNotes(out.entries)
    if (!out.refused && recheck.length) {
      console.log('items_mismatch', recheck.join(' / '))
      if (left() >= RETRY_MIN_LEFT_MS) {
        try {
          const second = await extract(client, first, input, categories, signal, recheck)
          if (!second.refused && preferRetry(out.entries, second.entries) === second.entries) out = second
          console.log('recheck_done', second.refused ? 'refused' : mismatchNotes(second.entries).length, Date.now() - started)
        } catch (e) {
          console.error('recheck_failed', e instanceof Error ? e.message : e, Date.now() - started)
        }
      } else {
        console.log('retry_skipped_deadline', Date.now() - started)
      }
    }
    if (out.refused) return fail('refused', '이 내용은 읽을 수 없어요. 직접 입력해 주세요.', 422)
    const entries: CheckedEntry[] = out.entries
    return json({ entries, note: out.result.note, model: out.model, usage: out.usage })
  } catch (e) {
    if (e instanceof WorkloadIdentityError) {
      // 토큰 교환 거절: 클라이언트가 세션을 새로 고친 뒤 한 번 다시 시도한다
      console.error('wif_exchange_failed', e.statusCode, e.requestId, e.message)
      return fail('wif_denied', 'AI 연결 인증에 실패했어요.', 502)
    }
    if (e instanceof Anthropic.APIUserAbortError) {
      // 마감(DEADLINE_MS)에 걸려 멈춤
      console.error('extract_deadline', Date.now() - started)
      return fail('timeout', '읽는 데 시간이 너무 걸렸어요. 사진 장수를 줄여 다시 해 주세요.', 504)
    }
    if (e instanceof Anthropic.APIError) {
      console.error('anthropic_error', e.status, e.requestID, e.message)
      if (e.status === 429) return fail('rate_limited', '잠시 후 다시 시도해 주세요.', 429)
      return fail('ai_error', 'AI 응답에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.', 502)
    }
    console.error('extract_failed', e)
    return fail('ai_error', '내용을 읽지 못했어요. 다시 시도하거나 직접 입력해 주세요.', 502)
  }
})
