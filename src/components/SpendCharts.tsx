// 통계 탭의 지출 비율(원형)과 항목별 지출 흐름(D-065). 큰 항목은 lib/stats.ts의 SPEND_GROUPS.
import { useEffect, useMemo, useState, type CSSProperties, type PointerEvent } from 'react'
import { daysInMonth, parseYM } from '../lib/dates'
import { won } from '../lib/format'
import { dailyCumulative, groupDetail, SPEND_GROUPS, spendShare, type SpendGroupKey } from '../lib/stats'
import { netAmount as netAmountOf } from '../lib/refunds'
import type { Category, Transaction } from '../lib/types'

const man = (n: number) => (n >= 10_000 ? `${Math.round(n / 10_000).toLocaleString('ko-KR')}만` : won(n))
const groupName = (k: SpendGroupKey) => SPEND_GROUPS.find((g) => g.key === k)!.name
/** 줄 번호를 CSS 변수로 넘겨 차례로 나타나게 한다(통계 막대와 같은 방식) */
const nth = (i: number) => ({ '--i': i }) as CSSProperties

/** 두 보기를 고르는 단추. 지출 비율과 흐름의 '전체'가 같은 값을 쓴다 */
export function TaxLoanToggle({ exclude, onChange }: { exclude: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="seg share-seg" role="group" aria-label="세금·대출이자">
      <button aria-pressed={!exclude} onClick={() => onChange(false)}>모두 포함</button>
      <button aria-pressed={exclude} onClick={() => onChange(true)}>세금·대출이자 빼고</button>
    </div>
  )
}

/** 이번 달 비율의 기간: 달 전체(오늘 뒤 고정지출 예정분까지) 또는 오늘까지 실제로 쓴 돈(D-065 보충 3) */
export type SharePeriod = 'month' | 'today'

/** 펼친 항목 안에서 보여 줄 큰 지출 수. 나머지는 내역 탭에서 */
const TOP_TXS = 5

/**
 * 지출 비율: 큰 항목마다 그 달 지출의 몇 %인지. 원형 + 이름·%·금액 목록(색만으로 구별하지 않게).
 * 항목(목록 줄이나 원형 조각)을 누르면 아래에 그 안의 분류와 큰 지출이 펼쳐지고, 내역 탭에서 그 항목만 볼 수 있다(D-065 보충)
 */
export function SpendShareCard({ cur, categories, m, today, upto, period, onPeriod, exclude, onExclude, onGroup, onCategory }: {
  /** 그 달 내역. 고정지출 예정분(planned)도 들어 있다 */
  cur: Transaction[]
  categories: Category[]
  /** 보고 있는 달(제목용) */
  m: number
  /** 오늘 YYYY-MM-DD ('오늘까지'는 이 날까지 실제로 쓴 돈) */
  today: string
  /** 이번 달이면 오늘 날짜(기간 단추를 보인다), 다른 달이면 undefined(달 전체만) */
  upto?: number
  period: SharePeriod
  onPeriod: (p: SharePeriod) => void
  exclude: boolean
  onExclude: (v: boolean) => void
  /** 내역 탭에서 한 항목(생활비 등)의 내역만 보기 */
  onGroup: (key: SpendGroupKey, name: string) => void
  /** 내역 탭에서 한 분류의 내역만 보기 */
  onCategory: (id: string | null, name: string) => void
}) {
  // 이번 달의 '오늘까지'는 오늘 뒤 날짜와 고정지출 예정분을 뺀다. 지난 달은 달 전체가 곧 쓴 돈이다
  const toDate = upto !== undefined && period === 'today'
  const scoped = useMemo(() => (toDate ? cur.filter((t) => !t.planned && t.occurred_on <= today) : cur), [cur, toDate, today])
  const month = useMemo(() => spendShare(cur, categories, false), [cur, categories])
  const all = useMemo(() => spendShare(scoped, categories, false), [scoped, categories])
  const net = useMemo(() => spendShare(scoped, categories, true), [scoped, categories])
  const planSum = useMemo(() => cur.filter((t) => t.planned && t.type === 'expense').reduce((s, t) => s + t.amount, 0), [cur])
  // 펼친 항목. closing이면 접히는 움직임(220ms) 뒤에 내린다
  const [panel, setPanel] = useState<{ key: SpendGroupKey; closing: boolean } | null>(null)
  const sel = panel && !panel.closing ? panel.key : null
  const detail = useMemo(() => (panel ? groupDetail(scoped, categories, panel.key) : null), [scoped, categories, panel])
  const [hot, setHot] = useState<SpendGroupKey | null>(null)
  useEffect(() => {
    if (!panel?.closing) return
    const t = setTimeout(() => setPanel((p) => (p?.closing ? null : p)), CLOSE_MS)
    return () => clearTimeout(t)
  }, [panel])
  const view = exclude ? net : all
  const taxLoan = all.rows.find((r) => r.key === 'taxloan')
  const panelRow = panel ? view.rows.find((r) => r.key === panel.key) : undefined
  const toggle = (k: SpendGroupKey) => setPanel((p) => (p && !p.closing && p.key === k ? { key: k, closing: true } : { key: k, closing: false }))
  // 세금·대출이자를 펼친 채 빼고 보기로 바꾸면 펼친 것을 바로 닫는다
  const chooseExclude = (v: boolean) => { if (v && panel?.key === 'taxloan') setPanel(null); onExclude(v) }
  const lit = hot ?? sel
  if (!month.total) return null

  return (
    <div className="card share-card">
      <h2 className="section-title">{m}월 지출 비율</h2>
      {upto !== undefined && (
        <div className="seg share-seg" role="group" aria-label="기간">
          <button aria-pressed={period === 'month'} onClick={() => onPeriod('month')}>{m}월 전체</button>
          <button aria-pressed={period === 'today'} onClick={() => onPeriod('today')}>오늘까지 ({upto === 1 ? '1일' : `1~${upto}일`})</button>
        </div>
      )}
      <TaxLoanToggle exclude={exclude} onChange={chooseExclude} />
      {!all.total && <p className="empty">{m}월 {upto}일까지 쓴 돈이 아직 없어요</p>}
      {all.total > 0 && <div className="share-body">
        {/* keys: 달 전체 항목. 기간·세금 단추를 바꿔도 조각이 남아 줄고 늘며 옮겨 간다 */}
        <Donut rows={view.rows} keys={month.rows.map((r) => r.key)} total={view.total} hot={lit} onHot={setHot} onPick={toggle} />
        <ul className="share-list" aria-label={`${exclude ? '세금·대출이자 빼고' : '모두 포함'} 항목별 비율. 누르면 안에 든 내역`}>
          {view.rows.map((r, i) => (
            <li key={r.key} style={nth(i)} className={lit && lit !== r.key ? 'dim' : undefined} onPointerEnter={() => setHot(r.key)} onPointerLeave={() => setHot(null)}>
              <button className="share-row" aria-expanded={sel === r.key} aria-controls="share-detail" onClick={() => toggle(r.key)}>
                <i className={`sw g-${r.key}`} aria-hidden="true" />
                <span className="nm">{r.name}</span>
                <b className="num pct">{r.pct}%</b>
                <span className="num amt">{won(r.amount)}원</span>
              </button>
            </li>
          ))}
        </ul>
      </div>}
      {panel && panelRow && detail && (
        // key: 다른 항목을 누르면 새로 펼친다. 펼치기·접기는 높이(0fr↔1fr)와 투명도(styles.css .share-detail-wrap)
        <div key={panel.key} className={`share-detail-wrap${panel.closing ? ' closing' : ''}`}>
          <div className="share-detail-clip">
          <div className="share-detail" id="share-detail">
            <div className="share-detail-head">
              <b><i className={`sw g-${panelRow.key}`} aria-hidden="true" />{panelRow.name}</b>
              <span className="num">{won(panelRow.amount)}원, {detail.txs.length}건</span>
            </div>
            <p className="share-sub">안에 든 분류</p>
            <div className="share-cats">
              {detail.cats.map((c, i) => (
                <button key={c.id ?? 'none'} className="share-cat" style={nth(i)} onClick={() => onCategory(c.id, c.name)}>
                  <span>{c.name} <span className="muted num">{c.count}건</span></span>
                  <b className="num">{won(c.amount)}원</b>
                </button>
              ))}
            </div>
            <p className="share-sub">큰 지출{detail.txs.length > TOP_TXS ? ` ${TOP_TXS}건` : ''}</p>
            <ul className="share-txs">
              {detail.txs.slice(0, TOP_TXS).map((t, i) => (
                <li key={t.id} style={nth(detail.cats.length + i)}>
                  <span className="d num">{Number(t.occurred_on.slice(5, 7))}/{Number(t.occurred_on.slice(8, 10))}</span>
                  <span className="t">{t.title || '이름 없음'}{t.planned && <span className="tag plan">예정</span>}</span>
                  <b className="num">{won(netAmountOf(t))}원</b>
                </li>
              ))}
            </ul>
            <button className="ghost share-all" onClick={() => onGroup(panelRow.key, panelRow.name)}>{panelRow.name} 내역 {detail.txs.length}건 모두 보기</button>
          </div>
          </div>
        </div>
      )}
      {all.total > 0 && <p className="tx-meta share-note">
        {toDate ? `${m}월 1~${upto}일에 실제로 쓴 돈이에요. ` : upto !== undefined && planSum > 0 ? `오늘 뒤에 나갈 고정지출 ${won(planSum)}원도 넣었어요. ` : ''}
        {!taxLoan
          ? `세금·대출이자가 없어 두 보기가 같아요. 합계 ${won(all.total)}원.`
          : exclude
            ? `세금·대출이자 ${won(taxLoan.amount)}원을 빼고 ${won(net.total)}원을 100%로 봤어요. 모두 넣으면 ${won(all.total)}원이에요.`
            : `세금·대출이자 ${won(taxLoan.amount)}원(${taxLoan.pct}%)까지 넣은 ${won(all.total)}원을 100%로 봤어요. 빼면 ${won(net.total)}원이에요.`}
      </p>}
    </div>
  )
}

/** 원형이 처음 그려지는 시간. 12시 방향에서 시계 방향으로 한 바퀴 */
const SWEEP_MS = 700
/** 펼친 항목이 접히는 시간(styles.css detail-close와 같다) */
const CLOSE_MS = 220
/** 감속 곡선(1-(1-t)^3)의 역: 바퀴의 p 지점에 닿는 시각. 조각마다 따로 움직여도 한 번의 감속하는 붓질처럼 보이게 */
const sweepAt = (p: number) => 1 - Math.cbrt(1 - Math.min(1, Math.max(0, p)))

/**
 * 원형(도넛). 조각 사이 2px 틈, 가운데에 이 보기의 합계. 조각에 손을 대면 목록의 그 줄만 진하게, 누르면 그 항목을 펼친다.
 * keys는 두 보기를 합친 항목: 빼고 보기에서 빠진 조각도 길이 0으로 남겨 두어, 보기를 바꾸면 조각이 줄고 늘며(250ms) 옮겨 간다.
 * 처음 그릴 때는 조각마다 자기 차례(--sd)에 자기 길이만큼(--sdur) 자라 한 바퀴가 이어 그려진다(styles.css slice-sweep)
 */
function Donut({ rows, keys, total, hot, onHot, onPick }: {
  rows: { key: SpendGroupKey; name: string; amount: number; pct: number }[]
  keys: SpendGroupKey[]
  total: number
  hot: SpendGroupKey | null
  onHot: (k: SpendGroupKey | null) => void
  onPick: (k: SpendGroupKey) => void
}) {
  const C = 100, R = 78, SW = 26
  const circ = 2 * Math.PI * R
  const gap = rows.length > 1 ? 2 : 0
  const byKey = new Map(rows.map((r) => [r.key, r]))
  // 조각마다 길이와 시작 자리(앞 조각 길이의 합). 이 보기에 없는 항목은 길이 0
  const lens = keys.map((k) => ((byKey.get(k)?.amount ?? 0) / (total || 1)) * circ)
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((s, v) => s + v, 0))
  return (
    <svg className="donut" viewBox="0 0 200 200" role="img"
      aria-label={`지출 비율 원형 그래프, 합계 ${won(total)}원: ${rows.map((r) => `${r.name} ${r.pct}%`).join(', ')}`}>
      <g transform={`rotate(-90 ${C} ${C})`}>
        {keys.map((k, i) => {
          const r = byKey.get(k)
          const a = sweepAt(starts[i] / circ), b = sweepAt((starts[i] + lens[i]) / circ)
          const sweep = { '--sd': `${Math.round(a * SWEEP_MS)}ms`, '--sdur': `${Math.max(1, Math.round((b - a) * SWEEP_MS))}ms` } as CSSProperties
          return (
            <circle key={k} className={`slice g-${k}${hot && hot !== k ? ' dim' : ''}`} cx={C} cy={C} r={R} fill="none" strokeWidth={SW} style={sweep}
              strokeDasharray={`${Math.max(0, lens[i] - gap)} ${circ}`} strokeDashoffset={-starts[i]} aria-hidden={r ? undefined : true}
              onPointerEnter={r ? () => onHot(k) : undefined} onPointerLeave={r ? () => onHot(null) : undefined} onClick={r ? () => onPick(k) : undefined}>
              {r && <title>{`${r.name} ${r.pct}%, ${won(r.amount)}원`}</title>}
            </circle>
          )
        })}
      </g>
      <text x={C} y={C - 6} textAnchor="middle" className="donut-k">{hot ? groupName(hot) : '합계'}</text>
      <text x={C} y={C + 16} textAnchor="middle" className="donut-v num">
        {hot ? `${rows.find((r) => r.key === hot)?.pct ?? 0}%` : `${man(total)}원`}
      </text>
    </svg>
  )
}

/**
 * 항목별 지출 흐름: 고른 항목이 1일부터 날마다 얼마나 쌓였는지, 지난달 같은 날까지와 견준다.
 * 내역은 실시간 알림으로 다시 읽히므로(useLiveUpdates) 한 사람이 기록하면 두 사람 화면이 바로 바뀐다
 */
export function SpendFlowCard({ cur, prev, categories, ym, prevYm, upto, exclude }: {
  cur: Transaction[]
  prev: Transaction[]
  categories: Category[]
  ym: string
  prevYm: string
  /** 이번 달이면 오늘 날짜(그날까지만 그린다), 지난 달이면 undefined */
  upto?: number
  /** '전체'에서 세금·대출이자를 뺄지(지출 비율의 단추와 같은 값) */
  exclude: boolean
}) {
  const [pick, setPick] = useState<SpendGroupKey | 'all'>('all')
  const [hover, setHover] = useState<number | null>(null)
  const nowLine = useMemo(() => dailyCumulative(cur, categories, ym, pick, exclude), [cur, categories, ym, pick, exclude])
  const prevLine = useMemo(() => dailyCumulative(prev, categories, prevYm, pick, exclude), [prev, categories, prevYm, pick, exclude])
  // 이번 달이나 지난달에 쓴 항목만 단추로(색 점은 항목의 색)
  const present = useMemo(() => SPEND_GROUPS.filter((g) =>
    dailyCumulative(cur, categories, ym, g.key).at(-1)! > 0 || dailyCumulative(prev, categories, prevYm, g.key).at(-1)! > 0), [cur, prev, categories, ym, prevYm])

  const days = daysInMonth(ym)
  const last = upto ?? days
  const now = nowLine.slice(0, last)
  if (!present.length) return null
  const label = pick === 'all' ? (exclude ? '세금·대출이자 뺀 지출' : '전체 지출') : groupName(pick)
  const { m } = parseYM(ym)
  const pm = parseYM(prevYm).m
  const nowAt = now.at(-1) ?? 0
  const prevAt = prevLine[Math.min(last, prevLine.length) - 1] ?? 0
  const diff = nowAt - prevAt
  const hasPrev = prevLine.at(-1)! > 0
  const compare = !hasPrev ? `${pm}월에는 기록이 없어요.` : diff === 0 ? `${pm}월 같은 날까지와 같아요.`
    : `${pm}월 ${upto ? `${Math.min(last, prevLine.length)}일까지` : '한 달'}보다 ${won(Math.abs(diff))}원 ${diff > 0 ? '더' : '덜'} 썼어요.`

  return (
    <div className="card flow-card">
      <h2 className="section-title">항목별 지출 흐름</h2>
      <div className="chips flow-chips" role="group" aria-label="항목">
        <button className="chip" aria-pressed={pick === 'all'} onClick={() => setPick('all')}>전체</button>
        {present.map((g) => (
          <button key={g.key} className="chip" aria-pressed={pick === g.key} onClick={() => setPick(g.key)}>
            <i className={`dot g-${g.key}`} aria-hidden="true" />{g.name}
          </button>
        ))}
      </div>
      <div className="legend">
        <span><i className={`sw g-${pick}`} />{m}월</span>
        <span><i className="sw prev" />{pm}월</span>
      </div>
      <FlowChart now={now} prev={prevLine} days={Math.max(days, prevLine.length)} group={pick} hover={hover} onHover={setHover} m={m} pm={pm} />
      <p className="readout num" aria-live="polite">
        {hover !== null
          ? `${hover}일까지 ${label}: ${m}월 ${hover <= now.length ? `${won(now[hover - 1])}원` : '아직'}, ${pm}월 ${hover <= prevLine.length ? `${won(prevLine[hover - 1])}원` : '없음'}`
          : `${upto ? `오늘(${upto}일)까지` : `${m}월 한 달`} ${label} ${won(nowAt)}원. ${compare}`}
      </p>
      <p className="tx-meta">{upto ? '두 사람이 기록하는 대로 바로 바뀌어요. 오늘 뒤에 나갈 고정지출은 넣지 않았어요.' : '날마다 쌓인 금액이에요.'}</p>
    </div>
  )
}

/** 누적 선 두 개(이번 달 = 항목 색, 지난달 = 흐린 회색). 축은 하나(원). 손가락·마우스를 대면 그날 값을 아래 문장에 */
function FlowChart({ now, prev, days, group, hover, onHover, m, pm }: {
  now: number[]; prev: number[]; days: number; group: SpendGroupKey | 'all'; hover: number | null; onHover: (d: number | null) => void; m: number; pm: number
}) {
  const W = 360, H = 170, L = 40, R = 30, T = 10, B = 22
  const pw = W - L - R, ph = H - T - B
  const raw = Math.max(1, ...now, ...prev)
  const mag = 10 ** Math.floor(Math.log10(raw))
  const max = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((v) => v >= raw) ?? raw
  const x = (d: number) => L + ((d - 1) / Math.max(1, days - 1)) * pw
  const y = (v: number) => T + ph - (v / max) * ph
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const pick = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const f = (e.clientX - box.left) / box.width
    onHover(Math.min(days, Math.max(1, Math.round(f * (days - 1)) + 1)))
  }
  const endNow = now.length
  const ticks = [1, 10, 20, days]
  return (
    <svg className="flow-chart" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`날마다 쌓인 지출 선그래프: ${m}월 ${endNow}일까지 ${won(now.at(-1) ?? 0)}원, ${pm}월 ${prev.length}일까지 ${won(prev.at(-1) ?? 0)}원`}>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} className="grid" />
          <text x={L - 6} y={y(max * f) + 4} className="axis" textAnchor="end">{man(max * f)}</text>
        </g>
      ))}
      {ticks.map((d) => <text key={d} x={x(d)} y={H - 6} className="axis" textAnchor="middle">{d}일</text>)}
      {/* 선은 처음과 항목을 바꿀 때(key) 왼쪽부터 그어진다(pathLength 1에 대시, styles.css line-draw). 내역이 바뀌어 모양만 달라질 때는 다시 긋지 않는다 */}
      {prev.length > 0 && <path key={`p-${group}`} d={path(prev)} pathLength={1} className="line prev" />}
      {endNow > 0 && <path key={`n-${group}`} d={path(now)} pathLength={1} className={`line now g-${group}`} />}
      {endNow > 0 && <circle key={`d-${group}`} cx={x(endNow)} cy={y(now[endNow - 1])} r={4.5} className={`end tip g-${group}`} />}
      {endNow > 0 && <text key={`v-${group}`} x={x(endNow) + 7} y={y(now[endNow - 1]) - 7} className="val tip">{man(now[endNow - 1])}</text>}
      {hover !== null && (
        <g className="cross">
          <line x1={x(hover)} x2={x(hover)} y1={T} y2={T + ph} />
          {hover <= prev.length && <circle cx={x(hover)} cy={y(prev[hover - 1])} r={4} className="prev-dot" />}
          {hover <= endNow && <circle cx={x(hover)} cy={y(now[hover - 1])} r={4} className={`end g-${group}`} />}
        </g>
      )}
      <rect x={L} y={T} width={pw} height={ph + B} className="hit" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => onHover(null)} />
    </svg>
  )
}
