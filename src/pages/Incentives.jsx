import { useMemo } from 'react'
import { Card, Empty, StatusPill, fmtMoney, fmtNum } from '../components/ui.jsx'
import { payPeriodOf } from '../lib/data.js'

export default function Incentives({ data, onMarkPaid, canManage }) {
  const periods = useMemo(() => {
    const map = new Map()
    for (const row of data.filter((r) => r.valid)) {
      const name = payPeriodOf(row.date)
      if (!map.has(name)) {
        map.set(name, { name, order: row.date.getFullYear() * 10000 + row.date.getMonth() * 100 + (row.date.getDate() <= 15 ? 1 : 16), enrollments: 0, total: 0, pending: 0, paid: 0 })
      }
      const period = map.get(name)
      period.enrollments += 1
      period.total += row.incentive
      if (row.paid === 'Pending') period.pending += row.incentive
      else period.paid += row.incentive
    }
    return [...map.values()].sort((a, b) => b.order - a.order)
  }, [data])

  const pendingRows = data
    .filter((r) => r.valid && r.paid === 'Pending')
    .sort((a, b) => b.date - a.date)
  const pending = pendingRows.reduce((sum, r) => sum + r.incentive, 0)
  const paid = data
    .filter((r) => r.valid && r.paid !== 'Pending')
    .reduce((sum, r) => sum + r.incentive, 0)

  return (
    <>
      <div className="section-intro">
        <div>
          <p className="eyebrow">Payroll workspace</p>
          <h2>Incentive payments</h2>
          <p>Review earned incentives by pay period and reconcile them against the latest payroll file.</p>
        </div>
        {canManage && (
          <button className="primary-button" onClick={() => onMarkPaid(pendingRows)} disabled={!pendingRows.length}>
            Mark payroll as paid
          </button>
        )}
      </div>

      <div className="metric-row metric-row-3">
        <div className="metric-card pending-metric"><span>Pending payout</span><strong>{fmtMoney(pending)}</strong><small>{fmtNum(pendingRows.length)} enrollments</small></div>
        <div className="metric-card"><span>Paid year to date</span><strong>{fmtMoney(paid)}</strong><small>Matched to payroll</small></div>
        <div className="metric-card"><span>Next pay period</span><strong>Aug 15</strong><small>Payroll cutoff · Aug 12</small></div>
      </div>

      <div className="grid grid-wide">
        <Card title="Pay periods" meta={`${periods.length} periods`} flush>
          {!periods.length ? <Empty /> : <div className="table-wrap"><table>
            <thead><tr><th>Pay period</th><th>Enrollments</th><th>Earned</th><th>Pending</th><th>Status</th></tr></thead>
            <tbody>{periods.map((p) => <tr key={p.name}>
              <td>{p.name}</td><td>{fmtNum(p.enrollments)}</td><td>{fmtMoney(p.total)}</td><td>{fmtMoney(p.pending)}</td>
              <td><StatusPill value={p.pending ? 'Pending' : 'Paid'} /></td>
            </tr>)}</tbody>
          </table></div>}
        </Card>

        <Card title="Payroll automation" meta="Microsoft Graph">
          <div className="automation-flow">
            <div className="flow-step done"><span>1</span><div><strong>Enrollment file synced</strong><small>SharePoint workbook</small></div></div>
            <div className="flow-line" />
            <div className="flow-step done"><span>2</span><div><strong>Eligibility calculated</strong><small>Valid records only</small></div></div>
            <div className="flow-line" />
            <div className="flow-step active"><span>3</span><div><strong>Awaiting payroll match</strong><small>{fmtMoney(pending)} outstanding</small></div></div>
          </div>
        </Card>
      </div>
    </>
  )
}
