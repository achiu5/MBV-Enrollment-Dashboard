import { useMemo, useState } from 'react'
import { Card, Empty, StatusPill, fmtMoney, fmtNum } from '../components/ui.jsx'

const PAGE_SIZE = 25

export default function Records({ data }) {
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = q
      ? data.filter((r) =>
          [r.employee, r.department, r.guest, r.folio, r.bonvoy, r.method, r.bonusType]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : data
    return [...rows].sort((a, b) => b.date - a.date)
  }, [data, query])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const slice = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE)

  return (
    <Card
      title="Enrollment Records"
      meta={
        <input
          className="search"
          placeholder="Search employee, guest, folio…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(0)
          }}
        />
      }
      flush
    >
      {!slice.length ? (
        <Empty />
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Method</th>
                  <th>Folio</th>
                  <th>Guest</th>
                  <th>Bonvoy #</th>
                  <th>Valid</th>
                  <th>Bonus type</th>
                  <th>Incentive</th>
                  <th>Paid</th>
                </tr>
              </thead>
              <tbody>
                {slice.map((r, i) => (
                  <tr key={`${r.folio}-${i}`}>
                    <td>{r.dateKey}</td>
                    <td>{r.employee}</td>
                    <td>{r.department}</td>
                    <td>{r.method}</td>
                    <td className={r.folio ? '' : 't-dim'}>{r.folio || '—'}</td>
                    <td>{r.guest}</td>
                    <td>{r.bonvoy}</td>
                    <td>
                      <StatusPill value={r.valid ? 'Yes' : 'No'} />
                    </td>
                    <td>{r.bonusType}</td>
                    <td>{fmtMoney(r.incentive)}</td>
                    <td>
                      {/*
                        Invalid can never be paid out; valid is either already
                        paid or still owed, so it never reads "No".
                      */}
                      <StatusPill
                        value={!r.valid ? 'No' : r.paid === 'No' ? 'Pending' : r.paid}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span>
              {fmtNum(current * PAGE_SIZE + 1)}–
              {fmtNum(current * PAGE_SIZE + slice.length)} of {fmtNum(filtered.length)}
            </span>
            <button disabled={current === 0} onClick={() => setPage(current - 1)}>
              Previous
            </button>
            <button disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              Next
            </button>
          </div>
        </>
      )}
    </Card>
  )
}
