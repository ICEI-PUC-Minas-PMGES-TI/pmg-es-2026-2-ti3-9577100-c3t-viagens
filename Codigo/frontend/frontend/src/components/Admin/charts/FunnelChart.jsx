import { useState } from 'react'
import { formatNumber, formatPercent } from '../../../utils/format'
import './charts.css'

const STAGE_COLORS = ['var(--color-navy-900)', 'var(--color-blue-700)', 'var(--chart-1)', 'var(--chart-4)']
const STAGE_W = 200
const STAGE_H = 58
const GAP = 3

/**
 * Funil de vendas (lead → cotação → proposta → fechamento). O formato é
 * desenhado como trapézios empilhados em SVG, cada um proporcional ao valor
 * do estágio; a coluna da direita traz o percentual sobre o topo do funil e
 * a queda em relação ao estágio anterior.
 */
function FunnelChart({ stages }) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const top = stages[0].value
  const height = stages.length * STAGE_H + (stages.length - 1) * GAP

  return (
    <div className="funnel-chart">
      <div className="funnel-chart__shape">
        <svg viewBox={`0 0 ${STAGE_W} ${height}`} role="img" aria-label="Funil de vendas">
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
              <polygon
                key={stage.label}
                className={`funnel-chart__stage${hoverIndex !== null && hoverIndex !== i ? ' is-dim' : ''}`}
                points={points}
                fill={STAGE_COLORS[i % STAGE_COLORS.length]}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
              />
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
              <div>
                <span className="funnel-chart__stat-label">{stage.label}</span>
                {dropOff !== null && <span className="funnel-chart__stat-drop">-{formatPercent(dropOff, 0)} vs. estágio anterior</span>}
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
  )
}

export default FunnelChart
