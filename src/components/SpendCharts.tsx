// 통계 탭의 지출 비율(원형)과 항목별 지출 흐름(D-065). 큰 항목은 lib/stats.ts의 SPEND_GROUPS.
import { useMemo, useState, type PointerEvent } from 'react'
import { daysInMonth, parseYM } from '../lib/dates'
import { won } from '../lib/format'
import { dailyCumulative, groupDetail, SPEND_GROUPS, spendShare, type SpendGroupKey } from '../lib/stats'
import { netAmount as netAmountOf } from '../lib/refunds'
import type { Category, Transaction } from '../lib/types'

const man = (n: number) => (n >= 10_000 ? `${Math.round(n / 10_000).toLocaleString('ko-KR')}만` : won(n))
const groupName = (k: SpendGroupKey) => SPEND_GROUPS.find((g) => g.key === k)!.name

/** 두 보기를 고르는 단추. 지출 비율과 흐름의 '전체'가 같은 값을 쓴다 */
export function TaxLoanToggle({ exclude, onChange }: { exclude: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="seg share-seg" role="group" aria-label="세금·대출이자">
      <button aria-pressed={!exclude} onClick={() => onChange(false)}>모두 포함</button>
      <button aria-pressed={exclude} onClick={() => onChange(true)}>세금·대출이자 빼고</button>
    </div>
  )
}

/** 펼친 항목 안에서 보여 줄 큰 지출 수. 나머지는 내역 탭에서 */
const TOP_TXS = 5

/**
 * 지출 비율: 큰 항목마다 그 달 지출의 몇 %인지. 원형 + 이름·%·금액 목록(색만으로 구별하지 않게).
 * 항목(목록 줄이나 원형 조각)을 누르면 아래에 그 안의 분류와 큰 지출이 펼쳐지고, 내역 탭에서 그 항목만 볼 수 있다(D-065 보충)
 */
export function SpendShareCard({ cur, categories, m, exclude, onExclude, onGroup, onCategory }: {
  cur: Transaction[]
  categories: Category[]
  /** 보고 있는 달(제목용) */
  m: number
  exclude: boolean
  onExclude: (v: boolean) => void
  /** 내역 탭에서 한 항목(생활비 등)의 내역만 보기 */
  onGroup: (key: SpendGroupKey, name: string) => void
  /** 내역 탭에서 한 분류의 내역만 보기 */
  onCategory: (id: string | null, name: string) => void
}) {
  const all = useMemo(() => spendShare(cur, categories, false), [cur, categories])
  const [sel, setSel] = useState<SpendGroupKey | null>(null)
  const detail = useMemo(() => (sel ? groupDetail(cur, categories, sel) : null), [cur, categories, sel])
  const net = useMemo(() => spendShare(cur, categories, true), [cur, categories])
  const [hot, setHot] = useState<SpendGroupKey | null>(null)
  const view = exclude ? net : all
  const taxLoan = all.rows.find((r) => r.key === 'taxloan')
  // 세금·대출이자를 펼친 채 빼고 보기로 바꾸면 펼친 것을 닫는다
  const selRow = view.rows.find((r) => r.key === sel)
  const toggle = (k: SpendGroupKey) => setSel((v) => (v === k ? null : k))
  const lit = hot ?? (selRow ? sel : null)
  if (!all.total) return null

  return (
    <div className="card share-card">
      <h2 className="section-title">{m}월 지출 비율</h2>
      <TaxLoanToggle exclude={exclude} onChange={onExclude} />
      <div className="share-body">
        <Donut rows={view.rows} total={view.total} hot={lit} onHot={setHot} onPick={toggle} />
        <ul className="share-list" aria-label={`${exclude ? '세금·대출이자 빼고' : '모두 포함'} 항목별 비율. 누르면 안에 든 내역`}>
          {view.rows.map((r) => (
            <li key={r.key} className={lit && lit !== r.key ? 'dim' : undefined} onPointerEnter={() => setHot(r.key)} onPointerLeave={() => setHot(null)}>
              <button className="share-row" aria-expanded={sel === r.key} aria-controls="share-detail" onClick={() => toggle(r.key)}>
                <i className={`sw g-${r.key}`} aria-hidden="true" />
                <span className="nm">{r.name}</span>
                <b className="num pct">{r.pct}%</b>
                <span className="num amt">{won(r.amount)}원</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {selRow && detail && (
        <div className="share-detail" id="share-detail">
          <div className="share-detail-head">
            <b><i className={`sw g-${selRow.key}`} aria-hidden="true" />{selRow.name}</b>
            <span className="num">{won(selRow.amount)}원, {detail.txs.length}건</span>
          </div>
          <p className="share-sub">안에 든 분류</p>
          <div className="share-cats">
            {detail.cats.map((c) => (
              <button key={c.id ?? 'none'} className="share-cat" onClick={() => onCategory(c.id, c.name)}>
                <span>{c.name} <span className="muted num">{c.count}건</span></span>
                <b className="num">{won(c.amount)}원</b>
              </button>
            ))}
          </div>
          <p className="share-sub">큰 지출{detail.txs.length > TOP_TXS ? ` ${TOP_TXS}건` : ''}</p>
          <ul className="share-txs">
            {detail.txs.slice(0, TOP_TXS).map((t) => (
              <li key={t.id}>
                <span className="d num">{Number(t.occurred_on.slice(5, 7))}/{Number(t.occurred_on.slice(8, 10))}</span>
                <span className="t">{t.title || '이름 없음'}{t.planned && <span className="tag plan">예정</span>}</span>
                <b className="num">{won(netAmountOf(t))}원</b>
              </li>
            ))}
          </ul>
          <button className="ghost share-all" onClick={() => onGroup(selRow.key, selRow.name)}>{selRow.name} 내역 {detail.txs.length}건 모두 보기</button>
        </div>
      )}
      <p className="tx-meta share-note">
        {!taxLoan
          ? `이번 달 세금·대출이자가 없어 두 보기가 같아요. 합계 ${won(all.total)}원.`
          : exclude
            ? `세금·대출이자 ${won(taxLoan.amount)}원을 빼고 ${won(net.total)}원을 100%로 봤어요. 모두 넣으면 ${won(all.total)}원이에요.`
            : `세금·대출이자 ${won(taxLoan.amount)}원(${taxLoan.pct}%)까지 넣은 ${won(all.total)}원을 100%로 봤어요. 빼면 ${won(net.total)}원이에요.`}
      </p>
    </div>
  )
}

/** 원형(도넛). 조각 사이 2px 틈, 가운데에 이 보기의 합계. 조각에 손을 대면 목록의 그 줄만 진하게, 누르면 그 항목을 펼친다 */
function Donut({ rows, total, hot, onHot, onPick }: { rows: { key: SpendGroupKey; name: string; amount: number; pct: number }[]; total: number; hot: SpendGroupKey | null; onHot: (k: SpendGroupKey | null) => void; onPick: (k: SpendGroupKey) => void }) {
  const C = 100, R = 78, SW = 26
  const circ = 2 * Math.PI * R
  const gap = rows.length > 1 ? 2 : 0
  // 조각마다 시작 자리(앞 조각 길이의 합)
  const lens = rows.map((r) => (r.amount / total) * circ)
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((s, v) => s + v, 0))
  return (
    <svg className="donut" viewBox="0 0 200 200" role="img"
      aria-label={`지출 비율 원형 그래프, 합계 ${won(total)}원: ${rows.map((r) => `${r.name} ${r.pct}%`).join(', ')}`}>
      <g transform={`rotate(-90 ${C} ${C})`}>
        {rows.map((r, i) => (
          <circle key={r.key} className={`slice g-${r.key}${hot && hot !== r.key ? ' dim' : ''}`} cx={C} cy={C} r={R} fill="none" strokeWidth={SW}
            strokeDasharray={`${Math.max(0, lens[i] - gap)} ${circ}`} strokeDashoffset={-starts[i]}
            onPointerEnter={() => onHot(r.key)} onPointerLeave={() => onHot(null)} onClick={() => onPick(r.key)}>
            <title>{`${r.name} ${r.pct}%, ${won(r.amount)}원`}</title>
          </circle>
        ))}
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
      {prev.length > 0 && <path d={path(prev)} className="line prev" />}
      {endNow > 0 && <path d={path(now)} className={`line now g-${group}`} />}
      {endNow > 0 && <circle cx={x(endNow)} cy={y(now[endNow - 1])} r={4.5} className={`end g-${group}`} />}
      {endNow > 0 && <text x={x(endNow) + 7} y={y(now[endNow - 1]) - 7} className="val">{man(now[endNow - 1])}</text>}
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
