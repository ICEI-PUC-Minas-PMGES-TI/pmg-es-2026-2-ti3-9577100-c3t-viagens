import { useId, useMemo, useState } from 'react'
import { formatCompactCurrency, formatCurrency, formatNumber } from '../../../utils/format'
import { niceScale, roundedTopRect } from './curve'
import { useChartWidth } from './useChartWidth'
import './charts.css'

const HEIGHT = 250
const TICKS = 4
const DEFAULT_COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)']

/**
 * Gráfico de barras verticais em SVG. Aceita série única (`{ label, value }`)
 * ou séries agrupadas (`{ label, values: [..] }`, com `seriesLabels`/`colors`
 * na mesma ordem). Tem grade, eixo de valores, barras com gradiente e tooltip.
 */
function BarChart({ data, seriesLabels, colors = DEFAULT_COLORS, valueType = 'number', showValueLabels = true }) {
  const [hover, setHover] = useState(null)
  const uid = useId()
  const [ref, width] = useChartWidth(560)

  const isCurrency = valueType === 'currency'
  const formatAxis = isCurrency ? formatCompactCurrency : formatNumber
  const formatFull = isCurrency ? formatCurrency : formatNumber
  const grouped = Boolean(data[0]?.values)
  const seriesCount = grouped ? data[0].values.length : 1

  const geo = useMemo(() => {
    const pad = { top: 28, right: 10, bottom: 32, left: isCurrency ? 62 : 38 }
    const innerW = Math.max(width - pad.left - pad.right, 10)
    const innerH = HEIGHT - pad.top - pad.bottom
    const allValues = grouped ? data.flatMap((d) => d.values) : data.map((d) => d.value)
    const { max } = niceScale(Math.max(...allValues, 0) * 1.1, TICKS, !isCurrency)
    const slotW = innerW / data.length
    const groupGap = Math.min(slotW * 0.28, 28)
    const barGap = grouped ? 4 : 0
    const barsAreaW = slotW - groupGap
    const barW = Math.min((barsAreaW - barGap * (seriesCount - 1)) / seriesCount, 56)
    const usedW = barW * seriesCount + barGap * (seriesCount - 1)
    return { pad, innerW, innerH, max, slotW, barGap, barW, usedW }
  }, [data, width, grouped, seriesCount, isCurrency])

  const { pad, innerH, max, slotW, barGap, barW, usedW } = geo
  const baseY = pad.top + innerH
  const yFor = (value) => baseY - (value / max) * innerH
  const labelsFit = !grouped && slotW > 54
  const labelEvery = slotW < 46 ? 2 : 1

  const hovered = hover !== null ? data[hover] : null
  const hoveredValues = hovered ? (grouped ? hovered.values : [hovered.value]) : []
  const hoveredTop = hovered ? Math.min(...hoveredValues.map(yFor)) : 0
  const hoveredX = hover !== null ? pad.left + hover * slotW + slotW / 2 : 0
  const tooltipLeft = Math.min(Math.max(hoveredX, 76), width - 76)

  return (
    <div className="bar-chart">
      <div className={`bar-chart__stage${hover !== null ? ' has-hover' : ''}`} ref={ref}>
        <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label="Gráfico de barras comparativo">
          <defs>
            {Array.from({ length: seriesCount }, (_, i) => (
              <linearGradient key={i} id={`${uid}-bar-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors[i % colors.length]} stopOpacity="1" />
                <stop offset="100%" stopColor={colors[i % colors.length]} stopOpacity="0.62" />
              </linearGradient>
            ))}
          </defs>

          {Array.from({ length: TICKS + 1 }, (_, i) => {
            const y = baseY - (i / TICKS) * innerH
            return (
              <g key={i}>
                <line className="area-chart__grid-line" x1={pad.left} x2={width - pad.right} y1={y} y2={y} />
                <text className="area-chart__axis-label" x={pad.left - 10} y={y + 3.5} textAnchor="end">
                  {formatAxis((max / TICKS) * i)}
                </text>
              </g>
            )
          })}

          {data.map((group, groupIndex) => {
            const slotX = pad.left + groupIndex * slotW + (slotW - usedW) / 2
            const values = grouped ? group.values : [group.value]
            const active = hover === groupIndex

            return (
              <g key={group.label}>
                {values.map((value, seriesIndex) => {
                  const x = slotX + seriesIndex * (barW + barGap)
                  const y = yFor(value)
                  const h = baseY - y
                  const showLabel = (showValueLabels && !grouped && labelsFit) || (active && grouped)

                  return (
                    <g key={seriesIndex}>
                      <path
                        className={`bar-chart__bar${active ? ' is-active' : ''}`}
                        style={{ '--i': groupIndex }}
                        d={roundedTopRect(x, y, Math.max(barW, 2), Math.max(h, 0), Math.min(7, barW / 2))}
                        fill={`url(#${uid}-bar-${seriesIndex})`}
                      />
                      {showLabel && value > 0 && (
                        <text className="bar-chart__value-label" x={x + barW / 2} y={y - 8} textAnchor="middle">
                          {formatAxis(value)}
                        </text>
                      )}
                    </g>
                  )
                })}

                <text
                  className={`bar-chart__axis-label${active ? ' is-active' : ''}`}
                  x={pad.left + groupIndex * slotW + slotW / 2}
                  y={HEIGHT - 10}
                  textAnchor="middle"
                >
                  {groupIndex % labelEvery === 0 || active ? group.label : ''}
                </text>

                <rect
                  x={pad.left + groupIndex * slotW}
                  y={0}
                  width={slotW}
                  height={HEIGHT}
                  fill="transparent"
                  onPointerEnter={() => setHover(groupIndex)}
                  onPointerLeave={() => setHover(null)}
                />
              </g>
            )
          })}
        </svg>

        {hovered && (
          <div className="chart-tooltip chart-tooltip--bar" style={{ left: tooltipLeft, top: Math.max(hoveredTop - 12, 0) }} role="status">
            <span>{hovered.label}</span>
            {hoveredValues.map((value, i) => (
              <strong key={i}>
                <i className="chart-tooltip__dot" style={{ background: colors[i % colors.length] }} />
                {seriesLabels?.[i] && <b>{seriesLabels[i]}</b>}
                {formatFull(value)}
              </strong>
            ))}
          </div>
        )}
      </div>

      {grouped && seriesLabels && (
        <div className="chart-legend chart-legend--center">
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