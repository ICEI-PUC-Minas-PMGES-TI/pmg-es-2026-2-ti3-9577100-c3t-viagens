import { useState } from 'react'
import { formatCompactCurrency, formatNumber } from '../../../utils/format'
import './charts.css'

const WIDTH = 560
const HEIGHT = 230
const PAD = { top: 24, right: 8, bottom: 28, left: 12 }
const DEFAULT_COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)']

function niceMax(value) {
  const rounded = Math.ceil(value / 10) * 10
  return rounded === 0 ? 10 : rounded
}

/**
 * Gráfico de barras verticais em SVG. Aceita série única (`{ label, value }`)
 * ou séries agrupadas (`{ label, values: [..] }`, com `seriesLabels`/`colors`
 * na mesma ordem) — usado tanto para "vendas por atendente" quanto para o
 * comparativo ano a ano.
 */
function BarChart({ data, seriesLabels, colors = DEFAULT_COLORS, valueType = 'number', showValueLabels = true }) {
  const [hover, setHover] = useState(null)
  const grouped = Boolean(data[0]?.values)
  const seriesCount = grouped ? data[0].values.length : 1
  const formatValue = valueType === 'currency' ? formatCompactCurrency : formatNumber

  const allValues = grouped ? data.flatMap((d) => d.values) : data.map((d) => d.value)
  const max = niceMax(Math.max(...allValues) * 1.2)

  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const slotW = innerW / data.length
  const groupGap = slotW * 0.22
  const barGap = grouped ? 3 : 0
  const barsAreaW = slotW - groupGap
  const barW = (barsAreaW - barGap * (seriesCount - 1)) / seriesCount

  const yFor = (value) => PAD.top + innerH - (value / max) * innerH

  return (
    <div className="bar-chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Gráfico de barras comparativo">
        <line className="area-chart__grid-line" x1={PAD.left} x2={WIDTH - PAD.right} y1={PAD.top + innerH} y2={PAD.top + innerH} />

        {data.map((group, groupIndex) => {
          const slotX = PAD.left + groupIndex * slotW + groupGap / 2
          const values = grouped ? group.values : [group.value]

          return (
            <g key={group.label}>
              {values.map((value, seriesIndex) => {
                const x = slotX + seriesIndex * (barW + barGap)
                const y = yFor(value)
                const h = PAD.top + innerH - y
                const isHovered = hover?.groupIndex === groupIndex && hover?.seriesIndex === seriesIndex

                return (
                  <g key={seriesIndex}>
                    <rect
                      className="bar-chart__bar"
                      x={x}
                      y={y}
                      width={Math.max(barW, 2)}
                      height={Math.max(h, 0)}
                      rx="3"
                      fill={colors[seriesIndex % colors.length]}
                      onMouseEnter={() => setHover({ groupIndex, seriesIndex, x: x + barW / 2, y })}
                      onMouseLeave={() => setHover(null)}
                    />
                    {showValueLabels && !grouped && (
                      <text className="bar-chart__value-label" x={x + barW / 2} y={y - 8} textAnchor="middle">
                        {formatValue(value)}
                      </text>
                    )}
                    {isHovered && grouped && (
                      <text className="bar-chart__value-label" x={x + barW / 2} y={y - 8} textAnchor="middle">
                        {formatValue(value)}
                      </text>
                    )}
                  </g>
                )
              })}

              <text className="bar-chart__axis-label" x={slotX + barsAreaW / 2} y={HEIGHT - 6} textAnchor="middle">
                {group.label}
              </text>
            </g>
          )
        })}
      </svg>

      {grouped && seriesLabels && (
        <div className="chart-legend" style={{ marginTop: 10 }}>
          {seriesLabels.map((label, i) => (
            <span key={label} className="chart-legend__item">
              <span className="chart-legend__dot" style={{ background: colors[i % colors.length] }} />
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default BarChart
