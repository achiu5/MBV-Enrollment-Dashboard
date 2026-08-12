import { useEffect, useRef, useState } from 'react'

/**
 * Categorical slots in fixed order — a series keeps its hue no matter how many
 * others are on screen. Slot 1 is the brand periwinkle so chrome and charts
 * agree; the rest are stepped away from it for separation, since the brand ramp
 * itself is too low-chroma to encode categories.
 *
 * Validated (light surface): worst adjacent CVD ΔE 9.1, normal-vision ΔE 19.6.
 * Slots 3–5 sit under 3:1 contrast, so every chart using them ships direct
 * labels or a table view.
 */
export const SERIES = [
  '#a6192e',
  '#2f5d7c',
  '#d68b3c',
  '#3d7f73',
  '#7a5c88',
  '#5d7c3e',
  '#4c78a8',
  '#bd4b4b',
]

export const TEXT_1 = '#211f1d'
export const TEXT_3 = '#746f69'
export const BORDER = '#e6e1dc'
// De-emphasis mark: Pale Sky darkened enough to read as a fill, not a tint.
export const NEUTRAL = '#9ca6c2'

/**
 * Single-hue purple ramp for the part-to-whole split — light → dark, ending on
 * brand Space Indigo. Steps are assigned by bonus type, never by rank, so a
 * filtered-out slice can't repaint the survivors.
 *
 * Validated (light surface, ordinal): monotone lightness, adjacent ΔL clear,
 * light end 2.33:1 vs surface, hue spread 11°.
 */
export const PURPLE_RAMP = ['#d9919b', '#a6192e', '#5f101e']

export const fmtNum = (n) => Number(n || 0).toLocaleString('en-US')
export const fmtMoney = (n) =>
  '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })
export const pct = (part, whole) => (whole ? ((part / whole) * 100).toFixed(1) + '%' : '—')

export function Card({ title, meta, children, flush = false }) {
  return (
    <div className="card">
      {(title || meta) && (
        <div className="card-head">
          <span className="card-title">{title}</span>
          {meta && <span className="card-meta">{meta}</span>}
        </div>
      )}
      <div className={flush ? 'card-body card-body-flush' : 'card-body'}>{children}</div>
    </div>
  )
}

export function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      {/* Proportional figures — tabular-nums makes display numbers look loose. */}
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note || ' '}</div>
    </div>
  )
}

/**
 * Plain-HTML chart legend. Recharts' own wrapper renders taller than the height
 * it reserves (colliding with the top axis label) and anchors to the plot rather
 * than the card, so identity lives here instead.
 */
export function ChartLegend({ items }) {
  return (
    <div className="chart-legend">
      {items.map((it) => (
        <span
          className={`chart-legend-item ${it.hidden ? 'chart-legend-placeholder' : ''}`}
          key={it.label}
          aria-hidden={it.hidden || undefined}
        >
          <span className="chart-legend-dot" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  )
}


export function Empty({ children = 'No records match the current filters.' }) {
  return <div className="empty">{children}</div>
}

export function StatusPill({ value }) {
  const key = String(value).toLowerCase()
  const tone = ['yes', 'paid', 'valid', 'connected'].includes(key)
    ? 'yes'
    : ['pending', 'medium', 'syncing'].includes(key)
      ? 'pending'
      : 'no'
  return <span className={`pill ${tone}`}>{value}</span>
}

const Chevron = () => (
  <svg
    width="11"
    height="11"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
)

/**
 * Multi-select filter. `value` is an array of selected options; empty means
 * "All", so callers treat empty as no filtering.
 */
export function Select({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = (opt) =>
    onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt])

  const summary =
    value.length === 0 ? 'All' : value.length === 1 ? value[0] : `${value.length} selected`

  return (
    <div className={`filter ${value.length ? 'is-set' : ''}`} ref={ref}>
      <button
        type="button"
        className="filter-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="filter-key">{label}</span>
        <span className="filter-summary">{summary}</span>
        <Chevron />
      </button>
      {open && (
        <div className="filter-menu" role="listbox" aria-multiselectable="true">
          <label className="filter-opt">
            <input
              type="checkbox"
              checked={value.length === 0}
              onChange={() => onChange([])}
            />
            <span>All</span>
          </label>
          <div className="filter-divider" />
          {options.map((o) => (
            <label key={o} className="filter-opt">
              <input
                type="checkbox"
                checked={value.includes(o)}
                onChange={() => toggle(o)}
              />
              <span>{o}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
