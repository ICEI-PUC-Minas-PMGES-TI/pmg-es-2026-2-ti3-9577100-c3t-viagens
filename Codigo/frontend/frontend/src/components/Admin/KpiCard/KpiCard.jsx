import { formatCurrency, formatCurrencyCents, formatNumber, formatPercent, formatSignedPercent } from '../../../utils/format'
import './KpiCard.css'

const FORMATTERS = {
  currency: formatCurrency,
  currencyCents: formatCurrencyCents,
  number: formatNumber,
  percent: (value) => formatPercent(value),
}

function TrendIcon({ up }) {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
      <path
        d={up ? 'M5 16l6-6 4 4 5-7' : 'M5 8l6 6 4-4 5 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Card de KPI usado na linha de métricas principais do dashboard. `sample`
 * marca o KPI como dado de exemplo (sem fonte real no banco ainda).
 */
function KpiCard({ label, value, format, variation, comparativo, sample }) {
  const formatValue = FORMATTERS[format] ?? formatNumber
  const temVariacao = variation !== null && variation !== undefined
  const positiva = temVariacao && variation >= 0

  return (
    <article className="kpi-card">
      <span className="kpi-card__label">
        {label}
        {sample && <span className="kpi-card__sample-tag">exemplo</span>}
      </span>
      <strong className="kpi-card__value">{formatValue(value)}</strong>
      <div className="kpi-card__foot">
        {temVariacao && (
          <span className={`kpi-card__variation${positiva ? ' is-positive' : ' is-negative'}`}>
            <TrendIcon up={positiva} />
            {formatSignedPercent(variation)}
          </span>
        )}
        {comparativo && <span className="kpi-card__comparativo">{comparativo}</span>}
      </div>
    </article>
  )
}

export default KpiCard
