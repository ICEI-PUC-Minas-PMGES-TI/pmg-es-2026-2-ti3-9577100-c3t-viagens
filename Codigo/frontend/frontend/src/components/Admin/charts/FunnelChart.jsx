import { useId, useState } from 'react'
import { formatNumber, formatPercent } from '../../../utils/format'
import './charts.css'

const STAGE_COLORS = ['var(--chart-1)', 'var(--chart-5)', 'var(--chart-3)', 'var(--chart-4)']
const STAGE_W = 220
const STAGE_H = 60
const GAP = 4

/**
 * Funil de vendas: trapézios empilhados e proporcionais ao valor de cada estágio.
 * À direita, o percentual sobre o topo e a queda em relação ao estágio anterior;
 * no rodapé, a conversão geral (último estágio / topo).
 */
function FunnelChart({ stages }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const uid = useId()
  const top = stages[0].value || 1
  const height = stages.length * STAGE_H + (stages.length - 1) * GAP
  const ultimo = stages[stages.length - 1].value
  const conversao = (ultimo / top) * 100

  return (
    <div className="funnel-chart-wrap">
      <div className="funnel-chart">
        <div className="funnel-chart__shape">
          <svg viewBox={`0 0 ${STAGE_W} ${height}`} role="img" aria-label="Funil de vendas">
            <defs>
              {stages.map((stage, i) => (
                <linearGradient key={stage.label} id={`${uid}-f-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={STAGE_COLORS[i % STAGE_COLORS.length]} stopOpacity="1" />
                  <stop offset="100%" stopColor={STAGE_COLORS[i % STAGE_COLORS.length]} stopOpacity="0.72" />
                </linearGradient>
              ))}
            </defs>
            {stages.map((stage, i) => {
              const topRatio = stage.value / top
              const nextRatio = i < stages.length - 1 ? stages[i + 1].value / top : topRatio * 0.82
              const topW = topRatio * STAGE_W
              const bottomW = nextRatio * STAGE_W
              const y0 = i * (STAGE_H + GAP)
              const y1 = y0 + STAGE_H
              const points = [
                [(STAGE_W - topW) / 2, y0],
                [(STAGE_W + topW) / 2, y0],
                [(STAGE_W + bottomW) / 2, y1],
                [(STAGE_W - bottomW) / 2, y1],
              ]
                .map((p) => p.join(','))
                .join(' ')

              return (
                <g key={stage.label}>
                  <polygon
                    className={`funnel-chart__stage${hoverIndex !== null && hoverIndex !== i ? ' is-dim' : ''}`}
                    style={{ '--i': i }}
                    points={points}
                    fill={`url(#${uid}-f-${i})`}
                    stroke={STAGE_COLORS[i % STAGE_COLORS.length]}
                    strokeWidth="3"
                    strokeLinejoin="round"
                    onMouseEnter={() => setHoverIndex(i)}
                    onMouseLeave={() => setHoverIndex(null)}
                  />
                  <text className="funnel-chart__stage-value" x={STAGE_W / 2} y={y0 + STAGE_H / 2 + 5} textAnchor="middle">
                    {formatNumber(stage.value)}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        <div className="funnel-chart__stats">
          {stages.map((stage, i) => {
            const dropOff = i > 0 && stages[i - 1].value > 0 ? (1 - stage.value / stages[i - 1].value) * 100 : null
            return (
              <div
                key={stage.label}
                className={`funnel-chart__stat-row${hoverIndex !== null && hoverIndex !== i ? ' is-dim' : ''}`}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
              >
                <span className="funnel-chart__stat-dot" style={{ background: STAGE_COLORS[i % STAGE_COLORS.length] }} />
                <div className="funnel-chart__stat-text">
                  <span className="funnel-chart__stat-label">{stage.label}</span>
                  {dropOff !== null && (
                    <span className="funnel-chart__stat-drop">−{formatPercent(dropOff, 0)} vs. estágio anterior</span>
                  )}
                </div>
                <div className="funnel-chart__stat-value">
                  <strong>{formatNumber(stage.value)}</strong>
                  <span>{formatPercent((stage.value / top) * 100, 0)} do topo</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <p className="funnel-chart__footer">
        Conversão geral <strong>{formatPercent(conversao, 1)}</strong>
        <span>das solicitações viraram reserva</span>
      </p>
    </div>
  )
}

export default FunnelChart