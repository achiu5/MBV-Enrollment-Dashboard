import { useMemo } from 'react'
import { Card, Empty, fmtNum, fmtMoney, pct } from '../components/ui.jsx'
import { TrendLines, RankedBars } from '../components/charts.jsx'
import { groupBy, monthlySeries, monthsIn } from '../lib/data.js'

const TOP_N = 6

/** Shared by "Employee trends" and "Department trends" — same shape, different key. */
export default function Trends({ data, dimension }) {
  const byEmployee = dimension === 'employee'
  const keyFn = byEmployee ? (r) => r.employee : (r) => r.department
  const label = byEmployee ? 'Employee' : 'Department'

  const groups = useMemo(() => groupBy(data, keyFn), [data, dimension])
  const months = useMemo(() => monthsIn(data), [data])
  const topKeys = groups.slice(0, TOP_N).map((g) => g.name)
  const trend = useMemo(
    () => monthlySeries(data, topKeys, keyFn, months),
    [data, topKeys.join('|'), months]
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
      <div className="grid grid-wide">
        <Card
          title={`Monthly Trend by ${label}`}
          meta={`Top ${Math.min(TOP_N, groups.length)} by valid`}
        >
          <TrendLines data={trend} keys={topKeys} height={280} />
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
