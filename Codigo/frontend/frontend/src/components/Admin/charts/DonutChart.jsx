import { useState } from 'react'
import { formatPercent } from '../../../utils/format'
import './charts.css'

const RADIUS = 60
const STROKE = 22
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const DEFAULT_COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-2)']

/**
 * Gráfico de rosca (donut) para dados de composição (ex.: tipo de produto,
 * forma de pagamento, origem dos clientes). Os valores são tratados como
 * percentuais de participação; passa o maior item por padrão no centro,
 * e sincroniza o hover entre o arco e a legenda.
 */
function DonutChart({ data, colors = DEFAULT_COLORS }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const total = data.reduce((sum, d) => sum + d.value, 0)

  const arcLens = data.map((d) => (d.value / total) * CIRCUMFERENCE)
  const segments = data.map((d, i) => ({
    ...d,
    arcLen: arcLens[i],
    dashoffset: -arcLens.slice(0, i).reduce((sum, len) => sum + len, 0),
    percent: (d.value / total) * 100,
    color: colors[i % colors.length],
  }))

  const focused = segments[hoverIndex ?? 0]

  return (
    <div className="donut-chart">
      <div className="donut-chart__svg-wrap">
        <svg viewBox="0 0 140 140" role="img" aria-label="Gráfico de composição em rosca">
          <circle cx="70" cy="70" r={RADIUS} fill="none" stroke="var(--color-blue-100)" strokeWidth={STROKE} />
          {segments.map((seg, i) => (
            <circle
              key={seg.label}
              className={`donut-chart__segment${hoverIndex !== null && hoverIndex !== i ? ' is-dim' : ''}`}
              cx="70"
              cy="70"
              r={RADIUS}
              fill="none"
              stroke={seg.color}
              strokeWidth={STROKE}
              strokeDasharray={`${seg.arcLen} ${CIRCUMFERENCE - seg.arcLen}`}
              strokeDashoffset={seg.dashoffset}
              onMouseEnter={() => setHoverIndex(i)}
              onMouseLeave={() => setHoverIndex(null)}
            />
          ))}
        </svg>
        <div className="donut-chart__center">
          <strong>{formatPercent(focused.percent, 0)}</strong>
          <span>{focused.label}</span>
        </div>
      </div>

      <div className="donut-chart__legend">
        {segments.map((seg, i) => (
          <button
            type="button"
            key={seg.label}
            className={`donut-chart__legend-row${hoverIndex !== null && hoverIndex !== i ? ' is-dim' : ''}`}
            onMouseEnter={() => setHoverIndex(i)}
            onMouseLeave={() => setHoverIndex(null)}
          >
            <span className="donut-chart__legend-dot" style={{ background: seg.color }} />
            <span className="donut-chart__legend-label">{seg.label}</span>
            <span className="donut-chart__legend-value">{formatPercent(seg.percent, 0)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default DonutChart
