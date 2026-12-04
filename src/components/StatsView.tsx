import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { fetchMonthlyTotals, fetchRange, friendlyError } from '../lib/api'
import { addMonths, dayOf, monthRange, parseYM } from '../lib/dates'
import { won } from '../lib/format'
import { categoryTrend, monthFacts, monthTips, weeklySpend } from '../lib/insights'
import { sumType } from '../lib/ledger'
import { lsGet, lsSet } from '../lib/localPrefs'
import { SCOPE_LABEL, SCOPES, type Lookup } from '../lib/lookup'
import { categoryBreakdown, monthSeries, OTHER_PLATFORM, pctChange, platformBreakdown, scopeSplit, type MonthPoint, type SpendGroupKey } from '../lib/stats'
import type { Category, Household, MonthTotal, Transaction } from '../lib/types'
import { BillCard } from './BillCard'
import { FuelCard } from './FuelCard'
import { Bar, StatsWait, useAppear } from './Loading'
import { SpendFlowCard, SpendShareCard, type SharePeriod } from './SpendCharts'

interface Props {
  household: Household
  ym: string
  today: string
  /** 그 달·지난달 내역. 고정지출 예정분(planned, D-030)도 들어 있다 */
  cur: Transaction[]
  prev: Transaction[]
  /** 12개월 막대에 더할 달별 고정지출 예정 합계(이번 달부터) */
  planTotals: MonthTotal[]
  /** 달을 넘겨 새 달 내역을 아직 못 받았을 때 */
  loading: boolean
  /** 내역을 다시 읽을 때마다 오른다(합계·주유 기록을 다시 읽는 신호) */
  txVersion: number
  lookup: Lookup
  categories: Category[]
  /** 관리비 고지서를 새로 저장하면 바뀐다 */
  billsVersion: number
  /** 관리비 고지서 넣기 */
  onBill: () => void
  /** 주유 영수증 넣기 (영수증 사진 입력) */
  onFuel: () => void
  /** 분류·플랫폼의 내역을 내역 탭에서 보기 */
  onCategory: (id: string | null, name: string) => void
  onPlatform: (name: string, kind: 'platform' | 'merchant' | 'other') => void
  /** 지출 비율의 한 항목(생활비 등)을 내역 탭에서 보기 */
  onGroup: (key: SpendGroupKey, name: string) => void
}

/** 줄 번호를 CSS 변수로 넘겨 막대가 위에서부터 차례로 자라게 한다(styles.css 통계 그래프의 움직임) */
const nth = (i: number) => ({ '--i': i }) as CSSProperties
const man = (n: number) => (n >= 10_000 ? `${Math.round(n / 10_000).toLocaleString('ko-KR')}만` : won(n))

export function StatsView({ household, ym, today, cur, prev, planTotals, loading, txVersion, lookup, categories, billsVersion, onBill, onFuel, onCategory, onPlatform, onGroup }: Props) {
  const [totals, setTotals] = useState<MonthTotal[] | null>(null)
  const [lastYear, setLastYear] = useState<Transaction[]>([])
  // 분류 추이용 지난 넉 달 (지난달·이번 달은 이미 받은 것을 쓴다)
  const [older, setOlder] = useState<Transaction[]>([])
  const [sel, setSel] = useState(ym)
  // 펼친 분류 (undefined: 없음, null: '분류 없음')
  const [openCat, setOpenCat] = useState<string | null | undefined>(undefined)
  const [err, setErr] = useState('')
  // 지출 비율·흐름에서 세금·대출이자를 뺄지(D-065). 기기에 기억해 다음에 열어도 같은 보기
  const [noTaxLoan, setNoTaxLoan] = useState(() => lsGet('stats-no-taxloan') === '1')
  const chooseNoTaxLoan = (v: boolean) => { setNoTaxLoan(v); lsSet('stats-no-taxloan', v ? '1' : '0') }
  // 이번 달 지출 비율의 기간(D-065 보충 3): 처음은 '오늘까지', 고른 것을 기기에 기억
  const [sharePeriod, setSharePeriod] = useState<SharePeriod>(() => (lsGet('stats-share-period') === 'month' ? 'month' : 'today'))
  const chooseSharePeriod = (p: SharePeriod) => { setSharePeriod(p); lsSet('stats-share-period', p) }
  const appear = useAppear(loading)

  useEffect(() => { setSel(ym); setOpenCat(undefined) }, [ym])

  // 작년 같은 달과 지난 넉 달. 이전 결제에 환불이 추가될 수도 있어 내역 변경 시에도 다시 읽는다.
  useEffect(() => {
    let alive = true
    const ly = addMonths(ym, -12)
    Promise.all([
      fetchRange(household.id, monthRange(ly).start, monthRange(ly).end),
      fetchRange(household.id, monthRange(addMonths(ym, -5)).start, monthRange(addMonths(ym, -2)).end),
    ]).then(([l, o]) => { if (alive) { setLastYear(l); setOlder(o); setErr('') } })
      .catch((e) => { if (alive) setErr(friendlyError(e)) })
    return () => { alive = false }
    // eslint-disable-next-line react/exhaustive-effect-dependencies -- txVersion은 내역을 다시 읽었다는 신호
  }, [household.id, ym, txVersion])

  // 내역이 바뀔 때마다(txVersion): 12개월 합계 (서버에서 더하는 가벼운 호출)
  useEffect(() => {
    let alive = true
    fetchMonthlyTotals(household.id, `${addMonths(ym, -12)}-01`, monthRange(ym).end)
      .then((t) => { if (alive) setTotals(t) })
      .catch((e) => { if (alive) setErr(friendlyError(e)) })
    return () => { alive = false }
    // eslint-disable-next-line react/exhaustive-effect-dependencies -- txVersion은 내역을 다시 읽었다는 신호
  }, [household.id, ym, txVersion])

  const series = useMemo(() => (totals ? monthSeries([...totals, ...planTotals], ym) : []), [totals, planTotals, ym])
  const cats = useMemo(() => categoryBreakdown(cur, prev, categories), [cur, prev, categories])
  const split = useMemo(() => scopeSplit(cur), [cur])
  const prevSplit = useMemo(() => scopeSplit(prev), [prev])
  const platforms = useMemo(() => platformBreakdown(cur, prev, categories), [cur, prev, categories])
  const insight = useMemo(() => ({ cur, prev, ym, today, categories }), [cur, prev, ym, today, categories])
  const facts = useMemo(() => monthFacts(insight), [insight])
  const tips = useMemo(() => monthTips(insight), [insight])
  const weeks = useMemo(() => weeklySpend(cur, ym, today), [cur, ym, today])
  const trendTxs = useMemo(() => [...older, ...prev, ...cur], [older, prev, cur])

  const isCurrent = ym === today.slice(0, 7)
  // 앞 달은 고정지출 예정분만 있는 달이라 꽉 찬 지난달·작년과 견주면 '크게 줄었다'처럼 틀린 말이 된다. 비교·살펴보기·제안을 뺀다
  const future = ym > today.slice(0, 7)
  const planned = cur.filter((t) => t.planned)
  const planSum = sumType(planned, 'expense')
  const upto = isCurrent ? dayOf(today) : undefined
  const { m } = parseYM(ym)
  // 지난달 기록이 아예 없으면 전액이 '늘었다'로 보이므로 비교하지 않는다
  const prevHas = (type: 'expense' | 'income') => prev.some((t) => t.type === type)
  const rows = (['expense', 'income'] as const).map((type) => {
    const now = sumType(cur, type, upto)
    return { type, now, hasPrev: prevHas(type), mom: now - sumType(prev, type, upto), momPct: pctChange(now, sumType(prev, type, upto)),
      yoy: now - sumType(lastYear, type, upto), yoyPct: pctChange(now, sumType(lastYear, type, upto)), hasLY: lastYear.some((t) => t.type === type) }
  })
  const noPrev = future || !prevHas('expense')
  const selPoint = series.find((p) => p.ym === sel)
  const maxCat = cats[0]?.amount ?? 0
  const maxPlat = Math.max(0, ...platforms.map((p) => p.amount))
  const maxWeek = Math.max(0, ...weeks.map((w) => w.amount))

  // key: 다른 달을 처음 불러올 때마다 내용이 새로 그려져 흐림 교차가 다시 일어난다
  if (loading) return <section key="wait" className="view"><StatsWait /></section>

  return (
    <section key="ready" className={`view${appear ? ` ${appear}` : ''}`}>
      {err && <p className="banner" role="alert">{err}</p>}

      <div className="card">
        <h2 className="section-title">{m}월 수입·지출</h2>
        {isCurrent && <p className="tx-meta" style={{ marginTop: -6, marginBottom: 6 }}>1~{upto}일 기준이에요. 전월·전년도 같은 기간과 비교해요.</p>}
        {rows.map((r) => (
          <div className="stat-row" key={r.type}>
            <span className="k">{r.type === 'expense' ? '지출' : '수입'}</span>
            <b className={`num ${r.type === 'expense' ? 'exp' : 'inc'}`}>{won(r.now)}</b>
            {!future && <span className="delta">전월 {r.hasPrev ? <Delta diff={r.mom} pct={r.momPct} /> : <span className="muted">기록 없음</span>}</span>}
            {!future && <span className="delta">전년 {r.hasLY ? <Delta diff={r.yoy} pct={r.yoyPct} /> : <span className="muted">기록 없음</span>}</span>}
          </div>
        ))}
        {planSum > 0 && (
          <p className="plan-note">
            {future
              ? <>고정지출 예정 <b className="num">{won(planSum)}원</b>({planned.length}건)이 들어 있어요. 아직 오지 않은 달이라 지난달·작년과 비교하지 않아요.</>
              : <>분류·주별·12개월과 비율의 "{m}월 전체"에는 오늘 뒤에 나갈 고정지출 <b className="num">{won(planSum)}원</b>도 넣었어요.</>}
          </p>
        )}
      </div>

      <SpendShareCard key={`share-${ym}`} cur={cur} categories={categories} m={m} today={today} upto={upto} period={sharePeriod} onPeriod={chooseSharePeriod}
        exclude={noTaxLoan} onExclude={chooseNoTaxLoan} onGroup={onGroup} onCategory={onCategory} />

      {!future && (
        <SpendFlowCard key={`flow-${ym}`} cur={cur} prev={prev} categories={categories} ym={ym} prevYm={addMonths(ym, -1)} upto={upto} exclude={noTaxLoan} />
      )}

      {!future && facts.length > 0 && (
        <div className="card">
          <h2 className="section-title">{m}월 살펴보기</h2>
          <ul className="facts">{facts.map((f) => <li key={f.key}>{f.text}</li>)}</ul>
        </div>
      )}

      {!future && tips.length > 0 && (
        <div className="card">
          <h2 className="section-title">절약 제안</h2>
          <ul className="tips">
            {tips.map((t) => (
              <li key={t.key} className="tip">
                <span>{t.text}</span>
                {t.saving !== null && t.saving > 0 && <span className="save num">한 달 약 {won(t.saving)}원</span>}
              </li>
            ))}
          </ul>
          <p className="tx-meta" style={{ marginTop: 10 }}>이번 달과 지난달 내역만 보고 찾은 제안이에요. 사정에 맞지 않으면 흘려 보내세요.</p>
        </div>
      )}

      {sumType(cur, 'expense') > 0 && (
        <div className="card">
          <h2 className="section-title">주별 지출</h2>
          {weeks.map((w, i) => (
            <div key={w.label} className={`week-row${w.future ? ' future' : ''}`}>
              <span className="k num">{w.label}</span>
              <div className="cat-bar" style={nth(i)}><i style={{ width: `${maxWeek ? (w.amount / maxWeek) * 100 : 0}%` }} /></div>
              <b className="num">{w.future && w.amount === 0 ? '아직' : won(w.amount)}</b>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h2 className="section-title">최근 12개월</h2>
        <div className="legend">
          <span><i className="sw exp" />지출</span>
          <span><i className="sw inc" />수입</span>
        </div>
        {totals ? <MonthChart points={series} sel={sel} onSelect={setSel} /> : <><Bar w="100%" h={160} /><p className="wait-sr" role="status">12개월 합계 불러오는 중</p></>}
        {selPoint && <p className="readout num">{readout(selPoint, today.slice(0, 7))}</p>}
        <details className="table-view">
          <summary>표로 보기</summary>
          <table>
            <thead><tr><th>월</th><th>지출</th><th>수입</th></tr></thead>
            <tbody>
              {series.slice().reverse().map((p, i) => (
                <tr key={p.ym} style={nth(i)}><td>{p.ym}</td><td className="num">{won(p.expense)}</td><td className="num">{won(p.income)}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>

      <div className="card">
        <h2 className="section-title">분류별 지출</h2>
        {cats.length === 0 && <p className="empty">이번 달 지출이 없어요</p>}
        {cats.length > 0 && <p className="tx-meta" style={{ marginTop: -6, marginBottom: 6 }}>{future ? '' : noPrev ? '지난달 기록이 없어 비교하지 않아요. ' : ''}눌러서 여섯 달 추이와 내역을 봐요.</p>}
        {cats.map((c, i) => {
          const open = openCat === c.id
          return (
            <div className="cat-row" key={c.id ?? 'none'}>
              <button className="cat-btn" aria-expanded={open} onClick={() => setOpenCat(open ? undefined : c.id)}>
                <div className="cat-top">
                  <span>{c.name} <span className="muted num">{Math.round(c.share * 100)}%</span></span>
                  <b className="num">{won(c.amount)}</b>
                </div>
                <div className="cat-bar" style={nth(i)}><i style={{ width: `${maxCat ? (c.amount / maxCat) * 100 : 0}%` }} /></div>
                {!noPrev && <span className="delta">{c.prev ? <Delta diff={c.amount - c.prev} pct={pctChange(c.amount, c.prev)} /> : <span className="muted">지난달 없음</span>}</span>}
              </button>
              {open && (
                <div className="cat-detail">
                  <Trend points={categoryTrend(trendTxs, c.id, ym)} />
                  <button className="ghost" onClick={() => onCategory(c.id, c.name)}>{c.name} 내역 보기</button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="card">
        <h2 className="section-title">대상별 지출</h2>
        <div className="summary four">
          {SCOPES.map((s) => (
            <div key={s}>
              <div className="k"><span className={`who ${lookup.colorOf(s)}`}>{SCOPE_LABEL[s]}</span></div>
              <div className="v num">{won(split[s])}</div>
              {!noPrev && <span className="delta">{prevSplit[s] || split[s] ? <Delta diff={split[s] - prevSplit[s]} pct={pctChange(split[s], prevSplit[s])} /> : null}</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="card shop-card">
        <h2 className="section-title">구매처별 지출</h2>
        {platforms.length === 0 && <p className="empty">{sumType(cur, 'expense') > 0 ? '구매처로 묶을 지출이 없어요' : '이번 달 지출이 없어요'}</p>}
        {platforms.map((p, i) => (
          <button className="cat-row cat-btn" key={`${p.kind}:${p.name}`} onClick={() => onPlatform(p.name, p.kind)}>
            <div className="cat-top">
              <span>{p.name} {p.kind === 'merchant' && <span className="tag">매장</span>} <span className="muted num">{p.count}건</span></span>
              <b className="num">{won(p.amount)}</b>
            </div>
            <div className="cat-bar" style={nth(i)}><i className={p.name === OTHER_PLATFORM ? 'other' : ''} style={{ width: `${maxPlat ? (p.amount / maxPlat) * 100 : 0}%` }} /></div>
            {!noPrev && <span className="delta">{p.prev ? <Delta diff={p.amount - p.prev} pct={pctChange(p.amount, p.prev)} /> : <span className="muted">지난달 없음</span>}</span>}
          </button>
        ))}
        <p className="note">온라인은 플랫폼 칸으로, 매장 결제는 가게 이름으로 묶어요. 한 번만 간 곳도 가게마다 따로 보여요. 상품별로 나눠 저장한 영수증은 가게 이름이 없어 맨 뒤 '가게 이름 없는 결제'에 모아요. 대출이자·관리비·보험처럼 산 게 아닌 돈과 자동으로 들어온 고정지출은 빼요. 눌러서 그 내역을 봐요.</p>
      </div>

      <BillCard householdId={household.id} reloadKey={billsVersion} onAdd={onBill} />
      <FuelCard householdId={household.id} version={billsVersion + txVersion} ym={ym} onAdd={onFuel} />
    </section>
  )
}

/** 12개월 그래프 아래 문장. 수입이 없으면 쓴 돈만, 수입보다 많이 썼으면 '더 썼어요'. 앞 달은 고정지출 예정분이라 '나갈 예정' */
function readout(p: MonthPoint, thisMonth: string): string {
  const { y, m } = parseYM(p.ym)
  const when = `${y}년 ${m}월에`
  if (p.ym > thisMonth && p.income === 0) return `${when} 고정지출 ${won(p.expense)}원이 나갈 예정이에요`
  if (p.income === 0) return `${when} ${won(p.expense)}원 썼어요`
  const left = p.income - p.expense
  if (left < 0) return `${when} ${won(p.expense)}원 쓰고 ${won(p.income)}원 들어와 ${won(-left)}원 더 썼어요`
  return `${when} ${won(p.expense)}원 쓰고 ${won(p.income)}원 들어와 ${won(left)}원 남았어요`
}

function Delta({ diff, pct }: { diff: number; pct: number | null }) {
  if (diff === 0) return <span className="muted">같아요</span>
  return (
    <span className="num">
      {diff > 0 ? '▲' : '▼'} {won(Math.abs(diff))}{pct !== null && ` (${diff > 0 ? '+' : ''}${pct}%)`}
    </span>
  )
}

/** 한 분류의 여섯 달 막대. 마지막(보고 있는 달)만 진하게 */
function Trend({ points }: { points: { ym: string; amount: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.amount))
  return (
    <div className="trend" role="img" aria-label={`여섯 달 추이: ${points.map((p) => `${parseYM(p.ym).m}월 ${won(p.amount)}원`).join(', ')}`}>
      {points.map((p, i) => (
        <div key={p.ym} className={`trend-bar${i === points.length - 1 ? ' on' : ''}`} style={nth(i)}>
          <span className="num">{p.amount ? man(p.amount) : ''}</span>
          <i style={{ height: `${(p.amount / max) * 100}%` }} />
          <span>{parseYM(p.ym).m}월</span>
        </div>
      ))}
    </div>
  )
}

/** 12개월 지출·수입 막대. 같은 단위(원)라 축은 하나. 달을 누르면 아래에 값이 나온다 */
function MonthChart({ points, sel, onSelect }: { points: MonthPoint[]; sel: string; onSelect: (ym: string) => void }) {
  const W = 360, H = 180, L = 40, R = 6, T = 8, B = 22
  const pw = W - L - R, ph = H - T - B
  const raw = Math.max(1, ...points.flatMap((p) => [p.expense, p.income]))
  const mag = 10 ** Math.floor(Math.log10(raw))
  const max = ([1, 2, 2.5, 5, 10].map((k) => k * mag).find((v) => v >= raw)) ?? raw
  const gw = pw / points.length
  const bw = Math.max(3, Math.min(10, (gw - 8) / 2))
  const y = (v: number) => T + ph - (v / max) * ph
  const bar = (x: number, v: number) => {
    const h = (v / max) * ph
    if (h <= 0) return ''
    const r = Math.min(4, bw / 2, h)
    const top = T + ph - h
    return `M${x},${T + ph}V${top + r}Q${x},${top} ${x + r},${top}H${x + bw - r}Q${x + bw},${top} ${x + bw},${top + r}V${T + ph}Z`
  }
  return (
    <svg className="month-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="최근 12개월 지출과 수입 막대그래프">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} className="grid" />
          <text x={L - 6} y={y(max * f) + 4} className="axis" textAnchor="end">{man(max * f)}</text>
        </g>
      ))}
      {points.map((p, i) => {
        const x0 = L + i * gw + (gw - (bw * 2 + 2)) / 2
        const { y: yy, m } = parseYM(p.ym)
        const on = p.ym === sel
        return (
          <g key={p.ym} className={on ? 'on' : 'off'} style={nth(i)} onClick={() => onSelect(p.ym)}>
            <rect x={L + i * gw} y={T} width={gw} height={ph + B} className="hit" />
            <path d={bar(x0, p.expense)} className="b exp" />
            <path d={bar(x0 + bw + 2, p.income)} className="b inc" />
            <text x={L + i * gw + gw / 2} y={H - 6} className={`axis${on ? ' strong' : ''}`} textAnchor="middle">
              {m === 1 || i === 0 ? `${String(yy).slice(2)}.${m}` : m}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
