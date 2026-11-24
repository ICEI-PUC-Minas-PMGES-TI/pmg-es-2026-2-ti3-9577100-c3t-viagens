import { useEffect, useState } from 'react'
import { formatCompactCurrency, formatNumber, formatPercent } from '../../../utils/format'
import './charts.css'

/**
 * Ranking horizontal (destinos mais vendidos, fornecedores mais utilizados).
 * O pódio (1º ao 3º) ganha destaque, cada linha mostra valor e participação,
 * e as barras animam de 0 até o valor final quando o card entra na tela.
 */
function RankingBars({ data, valueType = 'number', color = 'var(--chart-1)', unit = '' }) {
  const [ready, setReady] = useState(false)
  const max = Math.max(...data.map((d) => d.value), 0) || 1
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1
  const formatValue = valueType === 'currency' ? formatCompactCurrency : formatNumber

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <ol className="ranking-bars">
      {data.map((item, index) => (
        <li className="ranking-bars__row" key={item.label} style={{ '--delay': `${index * 70}ms` }}>
          <span className={`ranking-bars__pos ranking-bars__pos--${index < 3 ? index + 1 : 'n'}`}>{index + 1}</span>
          <div className="ranking-bars__main">
            <div className="ranking-bars__label-row">
              <span className="ranking-bars__label" title={item.label}>
                {item.label}
              </span>
              <span className="ranking-bars__value">
                {formatValue(item.value)}
                {unit}
                <small>{formatPercent((item.value / total) * 100, 0)}</small>
              </span>
            </div>
            <div className="ranking-bars__track">
              <div
                className="ranking-bars__fill"
                style={{ width: ready ? `${(item.value / max) * 100}%` : 0, '--bar': color }}
              />
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default RankingBars