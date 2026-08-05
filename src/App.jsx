import { useMemo, useState } from 'react'
import { Select } from './components/ui.jsx'
import {
  IconHome,
  IconTrend,
  IconUsers,
  IconCalendar,
  IconList,
} from './components/icons.jsx'
import {
  rows,
  applyFilters,
  YEARS,
  MONTHS,
  WEEKS,
  DEPARTMENTS,
  EMPLOYEES,
} from './lib/data.js'
import Overview from './pages/Overview.jsx'
import Trends from './pages/Trends.jsx'
import PeriodSummary from './pages/PeriodSummary.jsx'
import Records from './pages/Records.jsx'

// `label` is the sidebar entry; `title` is the page heading where it differs.
const NAV = [
  { id: 'overview', label: 'Overview', title: 'Overview Dashboard', icon: IconHome },
  { id: 'employee', label: 'Employee Trends', icon: IconTrend },
  { id: 'department', label: 'Department Trends', icon: IconUsers },
  { id: 'monthly', label: 'Monthly Summary', icon: IconCalendar },
  { id: 'weekly', label: 'Weekly Summary', icon: IconCalendar },
  { id: 'records', label: 'Enrollment Records', icon: IconList },
]

const EMPTY = { year: [], month: [], week: [], department: [], employee: [] }

export default function App() {
  const [page, setPage] = useState('overview')
  const [filters, setFilters] = useState({
    ...EMPTY,
    year: YEARS.length ? [YEARS[YEARS.length - 1]] : [],
  })

  const current = NAV.find((n) => n.id === page)
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))
  const data = useMemo(() => applyFilters(rows, filters), [filters])
  const active = Object.values(filters).reduce((n, v) => n + v.length, 0)

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          {/* Geometry, not a glyph — a text monogram gets clipped by the box. */}
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M5 18V7l7 7 7-7v11"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-text">
            <span className="brand-name">MBV</span>
            <span className="brand-sub">Enrollments</span>
          </span>
        </div>
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${page === id ? 'active' : ''}`}
            onClick={() => setPage(id)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </aside>

      <main className="main">
        <header className="page-head">
          <h1 className="title">{current.title ?? current.label}</h1>

          {/* One filter row scoping every page — never inside a chart card. */}
          <div className="filters">
            <Select label="Year" value={filters.year} options={YEARS} onChange={set('year')} />
            <Select
              label="Month"
              value={filters.month}
              options={MONTHS}
              onChange={set('month')}
            />
            <Select label="Week" value={filters.week} options={WEEKS} onChange={set('week')} />
            <Select
              label="Dept"
              value={filters.department}
              options={DEPARTMENTS}
              onChange={set('department')}
            />
            <Select
              label="Employee"
              value={filters.employee}
              options={EMPLOYEES}
              onChange={set('employee')}
            />
            {active > 0 && (
              <button className="filter-reset" onClick={() => setFilters(EMPTY)}>
                Clear all
              </button>
            )}
          </div>
        </header>

        {page === 'overview' && <Overview data={data} />}
        {page === 'employee' && <Trends data={data} dimension="employee" />}
        {page === 'department' && <Trends data={data} dimension="department" />}
        {page === 'monthly' && <PeriodSummary data={data} period="month" />}
        {page === 'weekly' && <PeriodSummary data={data} period="week" />}
        {page === 'records' && <Records data={data} />}
      </main>
    </div>
  )
}
