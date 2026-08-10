import { useMemo } from 'react'
import { Card, Empty, fmtNum, fmtMoney, pct } from '../components/ui.jsx'
import { ValidSplitBars } from '../components/charts.jsx'
import { monthsIn } from '../lib/data.js'

/** Shared by "Monthly summary" and "Weekly summary" — one row per period. */
export default function PeriodSummary({ data, period }) {
  const monthly = period === 'month'

  const buckets = useMemo(() => {
    const map = new Map()
    for (const r of data) {
      const key = monthly ? r.monthName : r.week
      if (!map.has(key)) {
        map.set(key, {
          name: key,
          // Weekly ticks are date ranges, so the axis shows just the start day.
          short: monthly ? key : key.split(' - ')[0],
          order: monthly ? r.month : r.weekStart,
          total: 0,
          Valid: 0,
          Invalid: 0,
          earned: 0,
          pending: 0,
        })
      }
      const b = map.get(key)
      b.total += 1
      if (r.valid) {
        b.Valid += 1
        b.earned += r.incentive
      } else {
        b.Invalid += 1
      }
      if (r.valid && r.paid === 'Pending') b.pending += r.incentive
    }
    return [...map.values()].sort((a, b) => a.order - b.order)
  }, [data, period])

  if (!data.length) {
    return (
      <Card>
        <Empty />
      </Card>
    )
  }

  // Fill gaps inside the covered range so the axis has no missing months.
  const chartData = monthly
    ? monthsIn(data).map(
        (m) =>
          buckets.find((b) => b.name === m) || { name: m, short: m, Valid: 0, Invalid: 0 }
      )
    : buckets

  const totals = buckets.reduce(
    (a, b) => ({
      total: a.total + b.total,
      Valid: a.Valid + b.Valid,
      Invalid: a.Invalid + b.Invalid,
      earned: a.earned + b.earned,
      pending: a.pending + b.pending,
    }),
    { total: 0, Valid: 0, Invalid: 0, earned: 0, pending: 0 }
  )

  return (
    <>
      <div className="grid">
        <Card
          title={monthly ? 'Valid vs Invalid by Month' : 'Valid vs Invalid by Week'}
          meta={`${fmtNum(totals.total)} signups · ${pct(totals.Valid, totals.total)} valid`}
        >
          <ValidSplitBars data={chartData} xKey="short" height={250} />
        </Card>
      </div>

      <Card
        title={monthly ? 'Monthly Summary' : 'Weekly Summary'}
        meta={`${buckets.length} ${monthly ? 'months' : 'weeks'}`}
        flush
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{monthly ? 'Month' : 'Week'}</th>
                <th>Signups</th>
                <th>Valid</th>
                <th>Invalid</th>
                <th>Valid rate</th>
                <th>Earned</th>
                <th>Pending</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.name}>
                  <td>{b.name}</td>
                  <td>{fmtNum(b.total)}</td>
                  <td>{fmtNum(b.Valid)}</td>
                  <td className={b.Invalid ? '' : 't-dim'}>{fmtNum(b.Invalid)}</td>
                  <td>{pct(b.Valid, b.total)}</td>
                  <td>{fmtMoney(b.earned)}</td>
                  <td className={b.pending ? '' : 't-dim'}>{fmtMoney(b.pending)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td>{fmtNum(totals.total)}</td>
                <td>{fmtNum(totals.Valid)}</td>
                <td>{fmtNum(totals.Invalid)}</td>
                <td>{pct(totals.Valid, totals.total)}</td>
                <td>{fmtMoney(totals.earned)}</td>
                <td>{fmtMoney(totals.pending)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </>
  )
}
