import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts'
import {
  SERIES,
  TEXT_1,
  TEXT_3,
  BORDER,
  NEUTRAL,
  ChartLegend,
  Empty,
  fmtNum,
  pct,
} from './ui.jsx'

const tick = { fontSize: 11.5, fill: TEXT_3 }
const grid = '#ebe9f2' // hairline, one shade off the surface — solid, never dashed

// Gutter reserved for the y labels; the plot — and every mark — begins after it.
const Y_GUTTER = 32

/**
 * Y tick drawn at x=0 so it lines up with the card title and legend, centred on
 * its gridline. The axis still reserves Y_GUTTER, so no mark reaches the label.
 */
const YTick = ({ y, payload }) => (
  <text x={0} y={y} dy={4} textAnchor="start" fontSize={11.5} fill={TEXT_3}>
    {payload.value}
  </text>
)

const yAxis = {
  width: Y_GUTTER,
  tick: <YTick />,
  tickLine: false,
  axisLine: false,
  allowDecimals: false,
}

const plotMargin = { top: 10, right: 12, left: 0, bottom: 0 }

/** Category label for horizontal bars, flush left with the card title. */
const CatTick = ({ y, payload }) => (
  <text x={0} y={y} dy={4} textAnchor="start" fontSize={12} fill={TEXT_3}>
    {payload.value}
  </text>
)

/** Right-anchor the final tick so it can't overflow the container edge. */
const XTick = ({ x, y, payload, index, count }) => (
  <text
    x={x}
    y={y}
    dy={13}
    textAnchor={index === count - 1 ? 'end' : 'middle'}
    fontSize={11.5}
    fill={TEXT_3}
  >
    {payload.value}
  </text>
)

const tip = {
  contentStyle: {
    borderRadius: 8,
    border: `1px solid ${BORDER}`,
    boxShadow: '0 8px 24px rgba(25,20,48,.12)',
    fontSize: 12.5,
    padding: '8px 10px',
  },
  labelStyle: { color: TEXT_1, fontWeight: 600, marginBottom: 4 },
  itemStyle: { padding: '1px 0' },
}


/**
 * `keys` get the categorical hues (capped at 8 — there is no distinguishable
 * 9th). `contextKeys` are drawn behind in neutral, so a large selection stays
 * fully visible without inventing colors nobody can tell apart.
 */
export function TrendLines({
  data,
  keys,
  contextKeys = [],
  stableLegendKeys = keys,
  stableContextCount = contextKeys.length,
  height = 260,
}) {
  // A single period has no segment to stroke, so the point itself must show.
  const onePoint = data.length < 2
  // Render every possible legend slot in both states. Inactive slots remain
  // invisible but keep their space, so wrapping—and therefore both axes—never
  // shifts when the user toggles Top 5.
  const items = [
    ...stableLegendKeys.map((k, i) => ({
      label: k,
      color: SERIES[i % SERIES.length],
      hidden: !keys.includes(k),
    })),
    ...(stableContextCount
      ? [{
          label: `Others (${stableContextCount})`,
          color: NEUTRAL,
          hidden: contextKeys.length === 0,
        }]
      : []),
  ]
  return (
    <>
      <ChartLegend items={items} />
      <div className="chart-fill" style={{ minHeight: height }}>
      <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={plotMargin}>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis
          dataKey="month"
          tick={<XTick count={data.length} />}
          tickLine={false}
          axisLine={{ stroke: BORDER }}
          interval={0}
        />
        <Tooltip {...tip} />
        {contextKeys.map((k) => (
          <Line
            key={k}
            type="linear"
            dataKey={k}
            stroke={NEUTRAL}
            strokeWidth={1.25}
            dot={onePoint ? { r: 3, strokeWidth: 0, fill: NEUTRAL } : false}
            activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }}
            legendType="none"
            isAnimationActive={false}
          />
        ))}
        {keys.map((k, i) => (
          <Line
            key={k}
            type="linear"
            dataKey={k}
            stroke={SERIES[i % SERIES.length]}
            strokeWidth={2}
            dot={onePoint ? { r: 3.5, strokeWidth: 0, fill: SERIES[i % SERIES.length] } : false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
            isAnimationActive={false}
          />
        ))}
        {/* Last child so the value labels paint above the series. */}
        <YAxis {...yAxis} />
        </LineChart>
      </ResponsiveContainer>
      </div>
    </>
  )
}

/**
 * Ranked horizontal bars. One series → one hue (slot 1); a per-bar ramp would
 * double-encode length as color. Values sit at the bar ends, so no x-axis.
 */
export function RankedBars({ data, dataKey = 'valid', labelWidth = 92 }) {
  return (
    <div
      className="chart-fill"
      style={{ minHeight: Math.max(76, data.length * 30 + 6) }}
    >
      <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 2, right: 40, left: 0, bottom: 2 }}
        /* No fixed barSize — thickness follows the band, so bars grow to fill a
           tall card rather than leaving it empty. The gap applies per side, so
           this leaves ~76% of the band for the bar, capped by maxBarSize. */
        barCategoryGap="12%"
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          tick={<CatTick />}
          tickLine={false}
          axisLine={false}
          width={labelWidth}
        />
        <Tooltip {...tip} cursor={{ fill: 'rgba(25,20,48,.04)' }} />
        <Bar
          dataKey={dataKey}
          name="Valid"
          fill={SERIES[0]}
          radius={[3, 5, 5, 3]}
          maxBarSize={34}
          isAnimationActive={false}
        >
          <LabelList
            dataKey={dataKey}
            position="right"
            offset={8}
            formatter={fmtNum}
            style={{ fontSize: 12, fill: TEXT_1, fontWeight: 600 }}
          />
        </Bar>
      </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Valid vs invalid per period. Invalid is neutral — only valid is the subject. */
export function ValidSplitBars({ data, xKey = 'name', height = 250 }) {
  return (
    <>
      <ChartLegend
        items={[
          { label: 'Valid', color: SERIES[0] },
          { label: 'Invalid', color: NEUTRAL },
        ]}
      />
      <div className="chart-fill" style={{ minHeight: height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={plotMargin} barGap={2} barCategoryGap="26%">
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={tick}
          tickLine={false}
          axisLine={{ stroke: BORDER }}
          dy={4}
        />
          <Tooltip {...tip} cursor={{ fill: 'rgba(25,20,48,.04)' }} />
          <Bar
            dataKey="Valid"
            fill={SERIES[0]}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="Invalid"
            fill={NEUTRAL}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
          {/* Last child so the value labels paint above the bars. */}
          <YAxis {...yAxis} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </>
  )
}

/**
 * 2D pie of the valid-enrollment split, with the exact percentages listed
 * beneath — the three shares sit within ~8 points of each other, and arc angles
 * that close are hard to rank by eye alone.
 */
export function SharePie({ data, total }) {
  if (!total) return <Empty>No enrollments to break down.</Empty>
  return (
    <div className="share-compact">
      <div className="share-donut">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="61%"
              outerRadius="92%"
              /* Surface-coloured gap between slices, not a border. */
              stroke="var(--surface)"
              strokeWidth={3}
              isAnimationActive={false}
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={d.color ?? SERIES[i % SERIES.length]} />
              ))}
            </Pie>
            <Tooltip
              {...tip}
              formatter={(v, n) => [`${fmtNum(v)} · ${pct(v, total)}`, n]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="share-center" aria-hidden="true">
          <strong>{fmtNum(total)}</strong>
          <span>valid</span>
        </div>
      </div>

      <div className="share-list">
        {data.map((d, i) => (
          <div key={d.name} className="share-row">
            {/* Dot and word share a flex line so they centre on each other, not
                on a row whose height comes from the larger percentage. */}
            <span className="share-label">
              <span
                className="share-dot"
                style={{ background: d.color ?? SERIES[i % SERIES.length] }}
              />
              <span className="share-name">{d.name}</span>
            </span>
            <span className="share-pct">{pct(d.value, total)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
