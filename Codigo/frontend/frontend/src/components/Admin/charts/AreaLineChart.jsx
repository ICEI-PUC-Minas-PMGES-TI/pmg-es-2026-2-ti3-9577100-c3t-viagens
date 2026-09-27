import { useId, useState } from 'react'
import { formatCompactCurrency, formatNumber } from '../../../utils/format'
import './charts.css'

const WIDTH = 640
const HEIGHT = 220
const PAD = { top: 16, right: 12, bottom: 26, left: 44 }

function niceMax(value) {
  const rounded = Math.ceil(value / 10) * 10
  return rounded === 0 ? 10 : rounded
}

/**
 * Gráfico de área/linha para séries temporais (ex.: faturamento mensal, volume
 * de reservas, novos clientes). SVG desenhado à mão, sem dependência externa.
 */
function AreaLineChart({ data, color = 'var(--chart-1)', valueType = 'number' }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const gradientId = useId()

  if (!data || data.length === 0) {
    return <p className="area-chart__empty">Sem dados para o período.</p>
  }

  const max = niceMax(Math.max(...data.map((d) => d.value)) * 1.15)
  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const formatValue = valueType === 'currency' ? formatCompactCurrency : formatNumber

  const xFor = (i) => PAD.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const yFor = (value) => PAD.top + innerH - (value / max) * innerH

  const points = data.map((d, i) => ({ x: xFor(i), y: yFor(d.value), ...d }))
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${PAD.top + innerH} L ${points[0].x} ${PAD.top + innerH} Z`

  const gridLevels = [0, 0.25, 0.5, 0.75, 1]

  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - rect.left) / rect.width
    const index = Math.round(ratio * (data.length - 1))
    setHoverIndex(Math.min(Math.max(index, 0), data.length - 1))
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : null
  const hoveredLeftPercent = hovered ? (hovered.x / WIDTH) * 100 : 0
  const tooltipTransform = hoverIndex === 0 ? 'translateX(2px)' : hoverIndex === data.length - 1 ? 'translateX(calc(-100% - 2px))' : 'translateX(-50%)'

  return (
    <div className="area-chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label="Gráfico de evolução no tempo">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridLevels.map((level) => {
          const y = PAD.top + innerH - level * innerH
          return (
            <g key={level}>
              <line className="area-chart__grid-line" x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} />
              <text className="area-chart__axis-label" x={PAD.left - 8} y={y + 3} textAnchor="end">
                {formatValue(max * level)}
              </text>
            </g>
          )
        })}

        <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {hovered && (
          <line
            className="area-chart__guide"
            x1={hovered.x}
            x2={hovered.x}
            y1={PAD.top}
            y2={PAD.top + innerH}
          />
        )}

        {points.map((p, i) => (
          <circle
            key={p.label}
            className="area-chart__point"
            cx={p.x}
            cy={p.y}
            r={hoverIndex === i ? 5 : 3}
            fill={color}
            stroke="var(--color-white)"
            strokeWidth={hoverIndex === i ? 2 : 1.5}
          />
        ))}

        {points.map((p, i) => (
          <text key={`label-${p.label}`} className="area-chart__axis-label" x={p.x} y={HEIGHT - 4} textAnchor="middle">
            {i % 2 === 0 || data.length <= 7 ? p.label : ''}
          </text>
        ))}

        <rect
          x={PAD.left}
          y={0}
          width={innerW}
          height={HEIGHT}
          fill="transparent"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
        />
      </svg>

      {hovered && (
        <div className="chart-tooltip" style={{ left: `${hoveredLeftPercent}%`, transform: tooltipTransform }}>
          <span>{hovered.label}</span>
          <strong>{valueType === 'currency' ? formatCompactCurrency(hovered.value) : formatNumber(hovered.value)}</strong>
        </div>
      )}
    </div>
  )
}

export default AreaLineChart
