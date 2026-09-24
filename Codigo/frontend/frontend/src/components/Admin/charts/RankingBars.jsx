import { useEffect, useState } from 'react'
import { formatCompactCurrency, formatNumber } from '../../../utils/format'
import './charts.css'

/**
 * Ranking horizontal (barras de progresso), usado para "destinos mais
 * vendidos" e "fornecedores/consolidadoras mais utilizados". As barras
 * animam de 0 até o valor final assim que o card entra na tela.
 */
function RankingBars({ data, valueType = 'number', color = 'var(--chart-1)', unit = '' }) {
  const [ready, setReady] = useState(false)
  const max = Math.max(...data.map((d) => d.value))
  const formatValue = valueType === 'currency' ? formatCompactCurrency : formatNumber

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="ranking-bars">
      {data.map((item, index) => (
        <div className="ranking-bars__row" key={item.label}>
          <span className="ranking-bars__pos">{index + 1}º</span>
          <div>
            <div className="ranking-bars__label-row">
              <span className="ranking-bars__label">{item.label}</span>
            </div>
            <div className="ranking-bars__track">
              <div
                className="ranking-bars__fill"
                style={{ width: ready ? `${(item.value / max) * 100}%` : 0, background: color }}
              />
            </div>
          </div>
          <span className="ranking-bars__value">
            {formatValue(item.value)}
            {unit}
          </span>
        </div>
      ))}
    </div>
  )
}

export default RankingBars
