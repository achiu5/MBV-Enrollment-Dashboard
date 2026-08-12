import { useEffect, useMemo, useRef, useState } from 'react'
import { Select } from './components/ui.jsx'
import {
  IconHome,
  IconTrend,
  IconUsers,
  IconCalendar,
  IconList,
  IconWallet,
  IconAlert,
  IconDownload,
  IconSync,
  IconDatabase,
} from './components/icons.jsx'
import {
  rows,
  applyFilters,
  YEARS,
  MONTHS,
  WEEKS,
  DEPARTMENTS,
  EMPLOYEES,
  METHODS,
  VALIDITY,
} from './lib/data.js'
import Overview from './pages/Overview.jsx'
import Trends from './pages/Trends.jsx'
import PeriodSummary from './pages/PeriodSummary.jsx'
import Records from './pages/Records.jsx'
import Incentives from './pages/Incentives.jsx'
import Quality from './pages/Quality.jsx'

const NAV = [
  { id: 'overview', label: 'Dashboard', title: 'Analytics dashboard', icon: IconHome },
  { id: 'records', label: 'Enrollments', icon: IconList },
  { id: 'incentives', label: 'Incentives', icon: IconWallet },
  { id: 'employee', label: 'Employee leaderboard', icon: IconTrend },
  { id: 'department', label: 'Departments', icon: IconUsers },
  { id: 'monthly', label: 'Monthly report', icon: IconCalendar },
  { id: 'weekly', label: 'Weekly report', icon: IconCalendar },
  { id: 'quality', label: 'Data quality', icon: IconAlert, managerOnly: true },
]

const EMPTY = {
  year: [], month: [], week: [], department: [], employee: [], method: [], validity: [], dateStart: '', dateEnd: '',
}

function RoleSwitcher({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const roles = ['Manager', 'Employee']

  useEffect(() => {
    if (!open) return
    const closeOutside = (event) => !ref.current?.contains(event.target) && setOpen(false)
    const closeOnEscape = (event) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="role-switcher" ref={ref}>
      <button
        type="button"
        className="role-trigger"
        aria-label="Access role"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{value}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </button>
      {open && (
        <div className="role-menu" role="listbox" aria-label="Choose access role">
          {roles.map((role) => (
            <button
              key={role}
              type="button"
              className={`role-option ${value === role ? 'selected' : ''}`}
              role="option"
              aria-selected={value === role}
              onClick={() => {
                onChange(role)
                setOpen(false)
              }}
            >
              <span className="role-option-mark">{value === role ? '✓' : ''}</span>
              {role}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function exportCsv(data) {
  const headers = ['Date', 'Employee', 'Department', 'Enrollment Method', 'Folio Number', 'Guest Name', 'Bonvoy Number', 'Validity', 'Incentive', 'Payment Status', 'Notes']
  const values = data.map((r) => [r.dateKey, r.employee, r.department, r.method, r.folio, r.guest, r.bonvoy, r.valid ? 'Valid' : 'Invalid', r.incentive, r.paid, r.notes])
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const blob = new Blob([[headers, ...values].map((line) => line.map(escape).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `marriott-enrollments-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function App() {
  const [page, setPage] = useState('overview')
  const [role, setRole] = useState('Manager')
  const [enrollmentRows, setEnrollmentRows] = useState(rows)
  const [syncing, setSyncing] = useState(false)
  const [lastSync, setLastSync] = useState('Today, 9:42 AM')
  const [filters, setFilters] = useState({
    ...EMPTY,
    year: YEARS.length ? [YEARS[YEARS.length - 1]] : [],
  })

  const canManage = role === 'Manager'
  const availableNav = NAV.filter((item) => canManage || !item.managerOnly)
  const current = availableNav.find((n) => n.id === page) || availableNav[0]
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))
  const data = useMemo(() => applyFilters(enrollmentRows, filters), [enrollmentRows, filters])
  const dataNoEmployee = useMemo(() => applyFilters(enrollmentRows, { ...filters, employee: [] }), [enrollmentRows, filters])
  const dataNoDepartment = useMemo(() => applyFilters(enrollmentRows, { ...filters, department: [] }), [enrollmentRows, filters])
  const active = Object.values(filters).reduce((n, value) => n + (Array.isArray(value) ? value.length : value ? 1 : 0), 0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  const handleRole = (nextRole) => {
    setRole(nextRole)
    if (nextRole === 'Employee') {
      setFilters((f) => ({ ...f, employee: [EMPLOYEES[0]] }))
      if (page === 'quality') setPage('overview')
    } else {
      setFilters((f) => ({ ...f, employee: [] }))
    }
  }

  const syncNow = () => {
    if (syncing) return
    setSyncing(true)
    window.setTimeout(() => {
      setSyncing(false)
      setLastSync('Just now')
    }, 1100)
  }

  const markPaid = (pendingRows) => {
    const keys = new Set(pendingRows.map((r) => `${r.dateKey}|${r.employee}|${r.folio}|${r.bonvoy}`))
    setEnrollmentRows((currentRows) => currentRows.map((r) => keys.has(`${r.dateKey}|${r.employee}|${r.folio}|${r.bonvoy}`) ? { ...r, paid: 'Yes' } : r))
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">M</span>
          <span className="brand-text"><span className="brand-name">Marriott</span><span className="brand-sub">Analytics</span></span>
        </div>

        <div className="nav-label">Workspace</div>
        <nav className="nav-list">
          {availableNav.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => setPage(id)}>
              <Icon />{label}
            </button>
          ))}
        </nav>

        <div className="pipeline-card">
          <div className="pipeline-head"><span className="status-dot" /><span>Pipeline healthy</span></div>
          <div className="pipeline-source"><IconDatabase /><div><strong>SharePoint</strong><small>via Microsoft Graph</small></div></div>
          <div className="pipeline-time">Last sync · {lastSync}</div>
        </div>
      </aside>

      <main className="main">
        <header className="page-head">
          <div className="topbar">
            <div><p className="eyebrow">Marriott Bonvoy enrollments</p><h1 className="title">{current.title ?? current.label}</h1></div>
            <div className="head-actions">
              <button className="action-button" onClick={syncNow} disabled={syncing}><IconSync className={syncing ? 'spin' : ''} />{syncing ? 'Syncing…' : 'Sync data'}</button>
              {canManage && <button className="action-button" onClick={() => exportCsv(data)}><IconDownload />Excel</button>}
              {canManage && <button className="action-button" onClick={() => window.print()}><IconDownload />PDF</button>}
              <div className="user-control">
                <span className="avatar">AC</span>
                <div className="user-identity">
                  <strong>Alyssa Chiu</strong>
                  <RoleSwitcher value={role} onChange={handleRole} />
                </div>
              </div>
            </div>
          </div>

          <div className="filters">
            <Select label="Year" value={filters.year} options={YEARS} onChange={set('year')} />
            <Select label="Month" value={filters.month} options={MONTHS} onChange={set('month')} />
            <Select label="Week" value={filters.week} options={WEEKS} onChange={set('week')} />
            <Select label="Department" value={filters.department} options={DEPARTMENTS} onChange={set('department')} />
            <Select label="Employee" value={filters.employee} options={EMPLOYEES} onChange={set('employee')} />
            <Select label="Method" value={filters.method} options={METHODS} onChange={set('method')} />
            <Select label="Validity" value={filters.validity} options={VALIDITY} onChange={set('validity')} />
            <div className="date-range"><span>Date range</span><input type="date" value={filters.dateStart} onChange={(e) => set('dateStart')(e.target.value)} aria-label="Start date" /><span>–</span><input type="date" value={filters.dateEnd} onChange={(e) => set('dateEnd')(e.target.value)} aria-label="End date" /></div>
            {active > 0 && <button className="filter-reset" onClick={() => setFilters(canManage ? EMPTY : { ...EMPTY, employee: [EMPLOYEES[0]] })}>Clear all</button>}
          </div>
        </header>

        <div className="page-content">
          {page === 'overview' && <Overview data={data} lastSync={lastSync} />}
          {page === 'employee' && <Trends data={dataNoEmployee} trendData={data} dimension="employee" />}
          {page === 'department' && <Trends data={dataNoDepartment} trendData={data} dimension="department" />}
          {page === 'monthly' && <PeriodSummary data={data} period="month" />}
          {page === 'weekly' && <PeriodSummary data={data} period="week" />}
          {page === 'records' && <Records data={data} />}
          {page === 'incentives' && <Incentives data={data} onMarkPaid={markPaid} canManage={canManage} />}
          {page === 'quality' && canManage && <Quality data={data} />}
        </div>
      </main>
    </div>
  )
}
