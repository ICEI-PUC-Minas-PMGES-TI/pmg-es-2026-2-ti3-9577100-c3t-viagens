import { useId, useMemo, useState } from 'react'
import { formatCompactCurrency, formatCurrency, formatNumber, formatSignedPercent } from '../../../utils/format'
import { monotonePath, niceScale } from './curve'
import { useChartWidth } from './useChartWidth'
import './charts.css'

const HEIGHT = 240
const TICKS = 4

/**
 * Gráfico de área/linha para séries temporais (faturamento, reservas, novos clientes).
 * SVG desenhado à mão, com curva suave, tooltip com variação, navegação por teclado
 * (setas) e resumo (total, média e pico) logo abaixo.
 */
function AreaLineChart({ data, color = 'var(--chart-1)', valueType = 'number', summary = true }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const gradientId = useId()
  const [ref, width] = useChartWidth()

  const isCurrency = valueType === 'currency'
  const formatAxis = isCurrency ? formatCompactCurrency : formatNumber
  const formatFull = isCurrency ? formatCurrency : formatNumber

  const geometry = useMemo(() => {
    if (!data || data.length === 0) return null
    const pad = { top: 18, right: 18, bottom: 30, left: isCurrency ? 62 : 40 }
    const innerW = Math.max(width - pad.left - pad.right, 10)
    const innerH = HEIGHT - pad.top - pad.bottom
    const peak = Math.max(...data.map((d) => d.value), 0)
    const { max } = niceScale(peak * 1.08, TICKS, !isCurrency)
    const xFor = (i) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
    const yFor = (v) => pad.top + innerH - (v / max) * innerH
    const points = data.map((d, i) => ({ ...d, x: xFor(i), y: yFor(d.value) }))
    const line = monotonePath(points)
    const baseY = pad.top + innerH
    const area = `${line} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`
    return { pad, innerW, innerH, max, points, line, area, baseY }
  }, [data, width, isCurrency])

  if (!geometry) {
    return <p className="area-chart__empty">Sem dados para o período.</p>
  }

  const { pad, innerW, innerH, max, points, line, area, baseY } = geometry
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const media = total / data.length
  const pico = data.reduce((best, d) => (d.value > best.value ? d : best), data[0])

  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const ratio = innerW === 0 ? 0 : (x - pad.left) / innerW
    const index = Math.round(ratio * (data.length - 1))
    setHoverIndex(Math.min(Math.max(index, 0), data.length - 1))
  }

  const handleKey = (event) => {
    const last = data.length - 1
    const keys = {
      ArrowRight: () => Math.min((hoverIndex ?? -1) + 1, last),
      ArrowLeft: () => Math.max((hoverIndex ?? last + 1) - 1, 0),
      Home: () => 0,
      End: () => last,
    }
    if (event.key === 'Escape') return setHoverIndex(null)
    if (keys[event.key]) {
      event.preventDefault()
      setHoverIndex(keys[event.key]())
    }
    return undefined
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : null
  const previous = hoverIndex > 0 ? points[hoverIndex - 1] : null
  const delta = hovered && previous && previous.value > 0 ? ((hovered.value - previous.value) / previous.value) * 100 : null
  const tooltipLeft = hovered ? Math.min(Math.max(hovered.x, 76), width - 76) : 0
  const lastPoint = points[points.length - 1]
  const labelEvery = width < 420 ? 3 : width < 560 ? 2 : 1
  const stepLabels = data.length > 7 ? Math.max(labelEvery, Math.ceil(data.length / 8)) : 1

  return (
    <div className="area-chart-wrap">
      <div
        className="area-chart"
        ref={ref}
        tabIndex={0}
        role="group"
        aria-label={`Gráfico de evolução com ${data.length} pontos. Use as setas para ler cada valor.`}
        onKeyDown={handleKey}
        onBlur={() => setHoverIndex(null)}
      >
        <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.34" />
              <stop offset="70%" stopColor={color} stopOpacity="0.07" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>

          {Array.from({ length: TICKS + 1 }, (_, i) => {
            const value = (max / TICKS) * i
            const y = baseY - (i / TICKS) * innerH
            return (
              <g key={i}>
                <line className="area-chart__grid-line" x1={pad.left} x2={width - pad.right} y1={y} y2={y} />
                <text className="area-chart__axis-label" x={pad.left - 10} y={y + 3.5} textAnchor="end">
                  {formatAxis(value)}
                </text>
              </g>
            )
          })}

          <path className="area-chart__area" d={area} fill={`url(#${gradientId})`} stroke="none" />
          <path
            className="area-chart__line-glow"
            d={line}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="area-chart__line"
            d={line}
            pathLength="1"
            fill="none"
            stroke={color}
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {hovered && (
            <line className="area-chart__guide" x1={hovered.x} x2={hovered.x} y1={pad.top} y2={baseY} />
          )}

          {!hovered && (
            <g className="area-chart__last">
              <circle className="area-chart__pulse" cx={lastPoint.x} cy={lastPoint.y} r="5" fill={color} />
              <circle cx={lastPoint.x} cy={lastPoint.y} r="4.5" fill={color} stroke="var(--surface)" strokeWidth="2" />
            </g>
          )}

          {hovered && (
            <g>
              <circle cx={hovered.x} cy={hovered.y} r="9" fill={color} opacity="0.18" />
              <circle cx={hovered.x} cy={hovered.y} r="5" fill={color} stroke="var(--surface)" strokeWidth="2.5" />
            </g>
          )}

          {points.map((p, i) => (
            <text
              key={`label-${p.label}-${i}`}
              className={`area-chart__axis-label${hoverIndex === i ? ' is-active' : ''}`}
              x={p.x}
              y={HEIGHT - 8}
              textAnchor={i === 0 && data.length > 1 ? 'start' : i === data.length - 1 && data.length > 1 ? 'end' : 'middle'}
            >
              {i % stepLabels === 0 || i === data.length - 1 || hoverIndex === i ? p.label : ''}
            </text>
          ))}

          <rect
            x={pad.left - 10}
            y={0}
            width={innerW + 20}
            height={HEIGHT}
            fill="transparent"
            onPointerMove={handleMove}
            onPointerDown={handleMove}
            onPointerLeave={() => setHoverIndex(null)}
          />
        </svg>

        {hovered && (
          <div
            className="chart-tooltip"
            style={{ left: tooltipLeft, top: Math.max(hovered.y - 14, 0) }}
            role="status"
          >
            <span>{hovered.label}</span>
            <strong>
              <i className="chart-tooltip__dot" style={{ background: color }} />
              {formatFull(hovered.value)}
            </strong>
            {delta !== null && (
              <em className={delta >= 0 ? 'is-up' : 'is-down'}>{formatSignedPercent(delta)} vs. anterior</em>
            )}
          </div>
        )}
      </div>

      {summary && (
        <dl className="area-chart__summary">
          <div>
            <dt>Total</dt>
            <dd>{formatFull(total)}</dd>
          </div>
          <div>
            <dt>Média por mês</dt>
            <dd>{formatFull(isCurrency ? media : Math.round(media * 10) / 10)}</dd>
          </div>
          <div>
            <dt>Pico</dt>
            <dd>
              {formatFull(pico.value)} <small>{pico.label}</small>
            </dd>
          </div>
        </dl>
      )}
    </div>
  )
}

export default AreaLineChart