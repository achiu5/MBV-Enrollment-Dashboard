import { useMemo, useState } from 'react'
import { Card, Stat, Empty, PURPLE_RAMP, fmtNum, fmtMoney, pct } from '../components/ui.jsx'
import { TrendLines, RankedBars, SharePie } from '../components/charts.jsx'
import { kpis, groupBy, monthlySeries, monthsIn, pivot, BONUS_TYPES } from '../lib/data.js'

const TOP_N = 5
// The categorical palette has 8 distinguishable slots; past that, series are
// drawn in neutral as context rather than given a colour nobody can tell apart.
const MAX_HUES = 8

export default function Overview({ data, lastSync }) {
  // The Employee filter decides who is on the chart; this only narrows that
  // selection to its strongest five.
  const [topOnly, setTopOnly] = useState(false)

  const k = useMemo(() => kpis(data), [data])
  const months = useMemo(() => monthsIn(data), [data])
  const byEmployee = useMemo(() => groupBy(data, (r) => r.employee), [data])
  const byDept = useMemo(() => groupBy(data, (r) => r.department), [data])

  const ranked = byEmployee.map((e) => e.name)
  const shown = topOnly ? ranked.slice(0, TOP_N) : ranked
  const trendKeys = shown.slice(0, MAX_HUES)
  const contextKeys = shown.slice(MAX_HUES)
  const stableLegendKeys = ranked.slice(0, MAX_HUES)
  const stableContextCount = Math.max(0, ranked.length - MAX_HUES)
  const trend = useMemo(
    () => monthlySeries(data, shown, (r) => r.employee, months),
    [data, shown.join('|'), months]
  )

  const bonus = useMemo(() => {
    const valid = data.filter((r) => r.valid)
    // Ramp step comes from the type's fixed position, not its rank, so a slice
    // dropping to zero never recolours the others.
    return BONUS_TYPES.map((t, i) => ({
      name: t,
      value: valid.filter((r) => r.bonusType === t).length,
      color: PURPLE_RAMP[i % PURPLE_RAMP.length],
    })).filter((d) => d.value > 0)
  }, [data])

  const summary = useMemo(
    () => pivot(data, (r) => r.employee, months, (r) => r.monthName).slice(0, TOP_N),
    [data, months]
  )
  const colTotals = months.map((m) => summary.reduce((s, r) => s + r[m], 0))
  const exceptions = data.filter((r) => !r.valid || !r.folio).length

  if (!data.length) {
    return (
      <Card>
        <Empty />
      </Card>
    )
  }

  const span = months.length === 1 ? months[0] : `${months[0]}–${months[months.length - 1]}`

  return (
    <>
      <div className="live-banner">
        <div><span className="status-dot" /><strong>Live data</strong><span>SharePoint enrollment workbook is connected</span></div>
        <div><span>{fmtNum(data.length)} records processed</span><span className="live-divider" /><span>Updated {lastSync}</span></div>
      </div>
      <div className="stats">
        <Stat label="Total enrollments" value={fmtNum(k.signups)} note={span} />
        <Stat
          label="Valid enrollments"
          value={fmtNum(k.valid)}
          note={`${pct(k.valid, k.signups)} of signups`}
        />
        <Stat
          label="Invalid enrollments"
          value={fmtNum(k.invalid)}
          note={`${pct(k.invalid, k.signups)} of signups`}
        />
        <Stat
          label="Incentives earned"
          value={fmtMoney(k.earned)}
          note="On valid enrollments"
        />
        <Stat label="Pending payments" value={fmtMoney(k.pending)} note="Awaiting payout" />
      </div>

      {exceptions > 0 && (
        <div className="exception-banner">
          <span className="exception-icon">!</span>
          <div><strong>{fmtNum(exceptions)} records need review</strong><span>Invalid enrollments or missing folio numbers may affect incentive eligibility.</span></div>
          <span className="exception-label">Data quality</span>
        </div>
      )}

      <div className="grid">
        <Card
          title="Monthly enrollment trend"
          meta={
            ranked.length > TOP_N && (
              <button
                type="button"
                className="chip"
                aria-pressed={topOnly}
                onClick={() => setTopOnly((v) => !v)}
              >
                {topOnly ? `Show all ${ranked.length}` : `Top ${TOP_N} only`}
              </button>
            )
          }
        >
          <TrendLines
            data={trend}
            keys={trendKeys}
            contextKeys={contextKeys}
            stableLegendKeys={stableLegendKeys}
            stableContextCount={stableContextCount}
            height={280}
          />
        </Card>
      </div>

      <div className="grid grid-3">
        <Card title="Employee leaderboard" meta="Valid enrollments">
          <RankedBars data={byEmployee.slice(0, TOP_N)} />
        </Card>
        <Card title="Department comparison" meta="Valid enrollments">
          <RankedBars data={byDept} />
        </Card>
        <Card title="Incentive mix" meta={`${fmtNum(k.valid)} valid`}>
          <SharePie data={bonus} total={bonus.reduce((s, d) => s + d.value, 0)} />
        </Card>
      </div>

      <Card title="Signups by Month" meta={`Top ${TOP_N} employees`} flush>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                {months.map((m) => (
                  <th key={m}>{m}</th>
                ))}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  {months.map((m) => (
                    <td key={m} className={r[m] ? '' : 't-dim'}>
                      {r[m]}
                    </td>
                  ))}
                  <td>
                    <strong>{fmtNum(r.total)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                {colTotals.map((t, i) => (
                  <td key={i}>{t}</td>
                ))}
                <td>{fmtNum(colTotals.reduce((a, b) => a + b, 0))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </>
  )
}
