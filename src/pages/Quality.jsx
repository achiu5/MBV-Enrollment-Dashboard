import { useMemo, useState } from 'react'
import { Card, Empty, StatusPill, fmtNum } from '../components/ui.jsx'

export default function Quality({ data }) {
  const [type, setType] = useState('All')
  const analysis = useMemo(() => {
    const counts = new Map()
    data.forEach((r) => counts.set(r.bonvoy, (counts.get(r.bonvoy) || 0) + 1))
    const duplicates = data.filter((r) => r.bonvoy && counts.get(r.bonvoy) > 1)
    const missing = data.filter((r) => !r.folio)
    const invalid = data.filter((r) => !r.valid)
    const issues = [
      ...duplicates.map((row) => ({ row, type: 'Duplicate Bonvoy', detail: `Bonvoy #${row.bonvoy} appears more than once`, severity: 'High' })),
      ...missing.map((row) => ({ row, type: 'Missing folio', detail: 'Folio number is required for verification', severity: 'Medium' })),
      ...invalid.map((row) => ({ row, type: 'Invalid record', detail: row.notes || 'Enrollment did not pass validation', severity: 'High' })),
    ]
    return { duplicates, missing, invalid, issues }
  }, [data])

  const visible = type === 'All' ? analysis.issues : analysis.issues.filter((i) => i.type === type)
  const clean = data.filter((r) => r.valid && r.folio).length
  const score = data.length ? Math.round((clean / data.length) * 100) : 100

  return (
    <>
      <div className="section-intro">
        <div><p className="eyebrow">Validation center</p><h2>Data quality</h2><p>Resolve exceptions before incentive payments are sent to payroll.</p></div>
        <div className={`quality-score ${score >= 90 ? 'good' : ''}`}><strong>{score}%</strong><span>Quality score</span></div>
      </div>

      <div className="metric-row metric-row-4">
        <button className={`metric-card metric-button ${type === 'All' ? 'selected' : ''}`} onClick={() => setType('All')}><span>All issues</span><strong>{fmtNum(analysis.issues.length)}</strong><small>Needs attention</small></button>
        <button className={`metric-card metric-button ${type === 'Duplicate Bonvoy' ? 'selected' : ''}`} onClick={() => setType('Duplicate Bonvoy')}><span>Duplicate Bonvoy #</span><strong>{fmtNum(analysis.duplicates.length)}</strong><small>Possible duplicates</small></button>
        <button className={`metric-card metric-button ${type === 'Missing folio' ? 'selected' : ''}`} onClick={() => setType('Missing folio')}><span>Missing folios</span><strong>{fmtNum(analysis.missing.length)}</strong><small>Cannot be verified</small></button>
        <button className={`metric-card metric-button ${type === 'Invalid record' ? 'selected' : ''}`} onClick={() => setType('Invalid record')}><span>Invalid records</span><strong>{fmtNum(analysis.invalid.length)}</strong><small>Failed validation</small></button>
      </div>

      <Card title="Flagged records" meta={`${fmtNum(visible.length)} results`} flush>
        {!visible.length ? <Empty>No issues found in this category.</Empty> : <div className="table-wrap"><table>
          <thead><tr><th>Issue</th><th>Date</th><th>Employee</th><th>Department</th><th>Guest</th><th>Record</th><th>Severity</th></tr></thead>
          <tbody>{visible.slice(0, 50).map((issue, i) => <tr key={`${issue.type}-${issue.row.dateKey}-${i}`}>
            <td><div className="issue-cell"><strong>{issue.type}</strong><span>{issue.detail}</span></div></td>
            <td>{issue.row.dateKey}</td><td>{issue.row.employee}</td><td>{issue.row.department}</td><td>{issue.row.guest}</td><td>{issue.row.folio || issue.row.bonvoy || '—'}</td>
            <td><StatusPill value={issue.severity} /></td>
          </tr>)}</tbody>
        </table></div>}
      </Card>
    </>
  )
}
