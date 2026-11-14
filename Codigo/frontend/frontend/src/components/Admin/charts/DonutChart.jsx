import { useState } from 'react'
import { formatPercent } from '../../../utils/format'
import './charts.css'

const RADIUS = 62
const STROKE = 18
const GAP = 3
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const DEFAULT_COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-2)']

/**
 * Gráfico de rosca para composição (formas de pagamento, modais, situação).
 * Segmentos separados por um pequeno espaço; o centro mostra o item em foco
 * (o maior por padrão) e o hover é sincronizado entre arco e legenda.
 * `formatValue` (opcional) exibe também o valor bruto na legenda.
 */
function DonutChart({ data, colors = DEFAULT_COLORS, formatValue }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1
  const gap = data.length > 1 ? GAP : 0

  const comprimentos = data.map((d) => (d.value / total) * CIRCUMFERENCE)
  const segments = data.map((d, i) => ({
    ...d,
    arcLen: Math.max(comprimentos[i] - gap, 0.01),
    dashoffset: -(comprimentos.slice(0, i).reduce((soma, len) => soma + len, 0) + gap / 2),
    percent: (d.value / total) * 100,
    color: colors[i % colors.length],
  }))

  const maiorIndice = segments.reduce((best, seg, i) => (seg.value > segments[best].value ? i : best), 0)
  const focused = segments[hoverIndex ?? maiorIndice]

  return (
    <div className="donut-chart">
      <div className="donut-chart__svg-wrap">
        <svg viewBox="0 0 160 160" role="img" aria-label="Gráfico de composição em rosca">
          <circle cx="80" cy="80" r={RADIUS} fill="none" stroke="var(--surface-soft)" strokeWidth={STROKE} />
          {segments.map((seg, i) => (
            <circle
              key={seg.label}
              className={`donut-chart__segment${hoverIndex === i ? ' is-active' : ''}${hoverIndex !== null && hoverIndex !== i ? ' is-dim' : ''}`}
              cx="80"
              cy="80"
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
            onFocus={() => setHoverIndex(i)}
            onBlur={() => setHoverIndex(null)}
          >
            <span className="donut-chart__legend-dot" style={{ background: seg.color }} />
            <span className="donut-chart__legend-main">
              <span className="donut-chart__legend-label">{seg.label}</span>
              <span className="donut-chart__legend-bar">
                <span style={{ width: `${seg.percent}%`, background: seg.color }} />
              </span>
            </span>
            <span className="donut-chart__legend-value">
              {formatPercent(seg.percent, 0)}
              {formatValue && <small>{formatValue(seg.value)}</small>}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default DonutChart