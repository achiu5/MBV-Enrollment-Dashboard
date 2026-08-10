import raw from '../data/enrollments.tsv?raw'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function money(v) {
  return Number(String(v || '').replace(/[^0-9.\-]/g, '')) || 0
}

// The export writes MM/DD/YYYY; earlier exports used YYYY-MM-DD. Accept both
// and build the date from parts so it stays in local time either way.
function parseDate(value) {
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value)
  if (slash) return new Date(+slash[3], +slash[1] - 1, +slash[2])
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3])
  return new Date(value)
}

// Monday that starts the week containing `date`.
function weekStartOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const dow = d.getDay() || 7 // Sunday (0) counts as the 7th day
  d.setDate(d.getDate() - (dow - 1))
  return d
}

const dayLabel = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}`

// "Jan 5 - Jan 11" — the week filter and weekly summary read as date ranges
// rather than opaque week numbers.
function weekLabelOf(start) {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
  return `${dayLabel(start)} - ${dayLabel(end)}`
}

function parse(text) {
  const lines = text.trim().split(/\r?\n/)
  const headers = lines[0].split('\t').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const cells = line.split('\t')
    const row = {}
    headers.forEach((h, i) => (row[h] = (cells[i] ?? '').trim()))
    const date = parseDate(row.Date)
    const pad = (n) => String(n).padStart(2, '0')
    const weekStart = weekStartOf(date)
    return {
      date,
      // Local-time ISO key; toISOString() would shift the day in western zones.
      dateKey: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      year: date.getFullYear(),
      month: date.getMonth(),
      monthName: MONTHS[date.getMonth()],
      weekStart: weekStart.getTime(),
      week: weekLabelOf(weekStart),
      employee: row.Employee,
      department: row.Department,
      method: row['Sign Up Method'],
      folio: row['Folio Number'],
      guest: row['Guest Name'],
      bonvoy: row['Bonvoy Number'],
      valid: row.Valid === 'Yes',
      incentive: money(row['Incentive Amount']),
      paid: row.Paid,
      bonusType: row['Bonus Type'],
      notes: row.Notes || '',
    }
  })
}

export const rows = parse(raw)

const uniqSorted = (vals) => [...new Set(vals)].sort()

// "Employee 12" sorts after "Employee 9", not lexically.
const naturalSort = (a, b) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

export const YEARS = uniqSorted(rows.map((r) => r.year)).map(String)
export const DEPARTMENTS = uniqSorted(rows.map((r) => r.department))
export const EMPLOYEES = [...new Set(rows.map((r) => r.employee))].sort(naturalSort)
export const METHODS = uniqSorted(rows.map((r) => r.method))
export const VALIDITY = ['Valid', 'Invalid']
export const BONUS_TYPES = uniqSorted(rows.map((r) => r.bonusType))
// Chronological, not alphabetical — "Feb 2" must not sort before "Jan 5".
export const WEEKS = [
  ...new Map(rows.map((r) => [r.week, r.weekStart])).entries(),
]
  .sort((a, b) => a[1] - b[1])
  .map(([label]) => label)
export { MONTHS }

// Each filter is an array of accepted values; empty means "All".
export function applyFilters(data, f) {
  const has = (sel, v) => !sel || sel.length === 0 || sel.includes(v)
  return data.filter(
    (r) =>
      has(f.year, String(r.year)) &&
      has(f.month, r.monthName) &&
      has(f.week, r.week) &&
      has(f.department, r.department) &&
      has(f.employee, r.employee) &&
      has(f.method, r.method) &&
      has(f.validity, r.valid ? 'Valid' : 'Invalid') &&
      (!f.dateStart || r.dateKey >= f.dateStart) &&
      (!f.dateEnd || r.dateKey <= f.dateEnd)
  )
}

export function payPeriodOf(date) {
  const month = MONTHS[date.getMonth()]
  const half = date.getDate() <= 15 ? '1–15' : `16–${new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()}`
  return `${month} ${half}, ${date.getFullYear()}`
}

// Months actually covered by the data, as a contiguous min..max range. Keeps
// charts from trailing flat-zero months when the export is partial-year.
export function monthsIn(data) {
  if (!data.length) return MONTHS
  const idx = data.map((r) => r.month)
  const lo = Math.min(...idx)
  const hi = Math.max(...idx)
  return MONTHS.slice(lo, hi + 1)
}

export function kpis(data) {
  const valid = data.filter((r) => r.valid)
  return {
    signups: data.length,
    valid: valid.length,
    invalid: data.length - valid.length,
    earned: valid.reduce((s, r) => s + r.incentive, 0),
    pending: data
      .filter((r) => r.valid && r.paid === 'Pending')
      .reduce((s, r) => s + r.incentive, 0),
  }
}

// Group rows by a key function, returning [{ name, total, valid, invalid, earned }] desc by valid.
export function groupBy(data, keyFn) {
  const map = new Map()
  for (const r of data) {
    const k = keyFn(r)
    if (!map.has(k)) map.set(k, { name: k, total: 0, valid: 0, invalid: 0, earned: 0 })
    const g = map.get(k)
    g.total += 1
    if (r.valid) {
      g.valid += 1
      g.earned += r.incentive
    } else {
      g.invalid += 1
    }
  }
  return [...map.values()].sort((a, b) => b.valid - a.valid || b.total - a.total)
}

// Monthly series with one numeric field per series key (employee, department, ...).
export function monthlySeries(data, seriesKeys, keyFn, months = MONTHS) {
  return months.map((m) => {
    const i = MONTHS.indexOf(m)
    const point = { month: m }
    for (const k of seriesKeys) point[k] = 0
    for (const r of data) {
      if (r.month !== i) continue
      const k = keyFn(r)
      if (k in point) point[k] += 1
    }
    return point
  })
}

export function pivot(data, rowKeyFn, colKeys, colKeyFn) {
  const map = new Map()
  for (const r of data) {
    const rk = rowKeyFn(r)
    if (!map.has(rk)) {
      const base = { name: rk, total: 0 }
      for (const c of colKeys) base[c] = 0
      map.set(rk, base)
    }
    const entry = map.get(rk)
    const ck = colKeyFn(r)
    if (ck in entry) entry[ck] += 1
    entry.total += 1
  }
  return [...map.values()].sort((a, b) => b.total - a.total)
}
