import { useMemo, useState } from 'react'
import { Card, Empty, fmtNum, fmtMoney, pct } from '../components/ui.jsx'
import { TrendLines, RankedBars } from '../components/charts.jsx'
import { groupBy, monthlySeries, monthsIn } from '../lib/data.js'

const TOP_N = 5
// The categorical palette has 8 distinguishable slots; past that, series are
// drawn in neutral as context rather than given a colour nobody can tell apart.
const MAX_HUES = 8

/**
 * Shared by "Employee trends" and "Department trends" — same shape, different key.
 *
 * `data` ignores this page's own dimension filter and feeds the ranking and the
 * table; `trendData` honours it and feeds the trend chart. So picking a
 * department narrows the lines without collapsing the comparison beside them.
 */
export default function Trends({ data, trendData = data, dimension }) {
  const byEmployee = dimension === 'employee'
  const keyFn = byEmployee ? (r) => r.employee : (r) => r.department
  const label = byEmployee ? 'Employee' : 'Department'

  // Everyone is plotted by default; this only narrows to the strongest few.
  const [topOnly, setTopOnly] = useState(false)

  const groups = useMemo(() => groupBy(data, keyFn), [data, dimension])
  const trendGroups = useMemo(() => groupBy(trendData, keyFn), [trendData, dimension])
  const months = useMemo(() => monthsIn(trendData), [trendData])

  const ranked = trendGroups.map((g) => g.name)
  const shown = topOnly ? ranked.slice(0, TOP_N) : ranked
  const trendKeys = shown.slice(0, MAX_HUES)
  const contextKeys = shown.slice(MAX_HUES)
  const stableLegendKeys = ranked.slice(0, MAX_HUES)
  const stableContextCount = Math.max(0, ranked.length - MAX_HUES)
  const trend = useMemo(
    () => monthlySeries(trendData, shown, keyFn, months),
    [trendData, shown.join('|'), months]
  )

  if (!data.length) {
    return (
      <Card>
        <Empty />
      </Card>
    )
  }

  const totals = groups.reduce(
    (a, g) => ({
      total: a.total + g.total,
      valid: a.valid + g.valid,
      invalid: a.invalid + g.invalid,
      earned: a.earned + g.earned,
    }),
    { total: 0, valid: 0, invalid: 0, earned: 0 }
  )

  return (
    <>
      <div className="grid grid-wide trend-comparison">
        <Card
          title={`Monthly Trend by ${label}`}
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
        <Card
          title={`Valid by ${label}`}
          meta={groups.length > 8 ? 'Top 8' : `All ${groups.length}`}
        >
          <RankedBars data={groups.slice(0, 8)} />
        </Card>
      </div>

      <Card title={`${label} Performance`} meta={`${groups.length} total`} flush>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{label}</th>
                <th>Signups</th>
                <th>Valid</th>
                <th>Invalid</th>
                <th>Valid rate</th>
                <th>Earned</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.name}>
                  <td>{g.name}</td>
                  <td>{fmtNum(g.total)}</td>
                  <td>{fmtNum(g.valid)}</td>
                  <td className={g.invalid ? '' : 't-dim'}>{fmtNum(g.invalid)}</td>
                  <td>{pct(g.valid, g.total)}</td>
                  <td>{fmtMoney(g.earned)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td>{fmtNum(totals.total)}</td>
                <td>{fmtNum(totals.valid)}</td>
                <td>{fmtNum(totals.invalid)}</td>
                <td>{pct(totals.valid, totals.total)}</td>
                <td>{fmtMoney(totals.earned)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </>
  )
}
