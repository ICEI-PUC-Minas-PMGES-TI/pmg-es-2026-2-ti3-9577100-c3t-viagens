import { useId } from 'react'
import { useContagem } from '../../../hooks/useContagem'
import { formatCurrency, formatCurrencyCents, formatNumber, formatPercent, formatSignedPercent } from '../../../utils/format'
import { useSpotlight } from '../../../hooks/useSpotlight'
import { monotonePath } from '../charts/curve'
import './KpiCard.css'

const FORMATTERS = {
  currency: formatCurrency,
  currencyCents: formatCurrencyCents,
  number: formatNumber,
  percent: (value) => formatPercent(value),
}

/** Ícones disponíveis via prop `icon` (traço de 24x24). */
const ICONS = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  percent: (
    <>
      <path d="M18 6 6 18" />
      <circle cx="7.5" cy="7.5" r="2.3" />
      <circle cx="16.5" cy="16.5" r="2.3" />
    </>
  ),
  inbox: (
    <>
      <path d="M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5Z" />
      <path d="M3.5 13.5h5l1 2.5h5l1-2.5h5" />
    </>
  ),
  plane: (
    <>
      <path d="M21 4 3 11l7 2.5L12.5 21 21 4Z" />
      <path d="M10 13.5 21 4" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <circle cx="16.6" cy="14.5" r="1.2" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17Z" />
      <path d="M9 8.5h6M9 12h6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 3 19.5h18L12 4Z" />
      <path d="M12 10v4.5M12 17.3v.1" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.3" />
      <path d="M2.8 20c.7-3.4 3.3-5.3 6.2-5.3s5.5 1.9 6.2 5.3M15.5 6.4c1.6.4 2.8 1.8 2.8 3.5 0 1.6-1 2.9-2.4 3.4M16.9 14.9c2.3.5 4 2.1 4.4 4.6" />
    </>
  ),
  trend: (
    <>
      <path d="M3.5 17 9.5 11l4 4 7-7.5" />
      <path d="M15 7.5h5.5V13" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.5V4.5h8l9 9-8 8-9-9Z" />
      <circle cx="8" cy="8.5" r="1.2" />
    </>
  ),
  star: <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7 6.9 19.4l1-5.6-4.1-4 5.7-.8L12 3.8Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.3l2.4 2.4 4.6-5" />
    </>
  ),
}

function KpiIcon({ name }) {
  const shape = ICONS[name]
  if (!shape) return null
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shape}
    </svg>
  )
}

function TrendIcon({ up }) {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
      <path
        d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Mini gráfico de tendência (últimos períodos) exibido no canto do card. */
function Sparkline({ values }) {
  const gradientId = useId()
  if (!values || values.length < 2) return null

  const W = 96
  const H = 34
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const points = values.map((v, i) => ({
    x: 2 + (i / (values.length - 1)) * (W - 4),
    y: 4 + (1 - (v - min) / range) * (H - 8),
  }))
  const line = monotonePath(points)
  const last = points[points.length - 1]

  return (
    <svg className="kpi-card__spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L ${last.x} ${H} L ${points[0].x} ${H} Z`} fill={`url(#${gradientId})`} />
      <path className="kpi-card__spark-line" pathLength="1" d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="2.6" fill="currentColor" stroke="var(--surface)" strokeWidth="1.5" />
    </svg>
  )
}

/**
 * Card de KPI da linha de métricas principais.
 * - `icon`: nome de um ícone (calendar, percent, inbox, plane, wallet, receipt, alert, users, trend, tag, star, clock, check).
 * - `accent`: blue | teal | amber | purple | red | green (cor do ícone, brilho e sparkline).
 * - `trend`: lista de números para a mini curva de tendência.
 * - `loading`: mostra o esqueleto no lugar do valor.
 * - `sample`: marca o KPI como dado de exemplo (sem fonte real no banco).
 */
function KpiCard({ label, value, format, variation, comparativo, sample, icon, accent = 'blue', trend, loading = false }) {
  const formatValue = FORMATTERS[format] ?? formatNumber
  const temVariacao = variation !== null && variation !== undefined
  const positiva = temVariacao && variation >= 0
  // A contagem trabalha com inteiros; multiplicamos por 100 para preservar os centavos.
  const aoMover = useSpotlight()
  const animado = useContagem(Math.round((Number(value) || 0) * 100), 900) / 100

  return (
    <article className="kpi-card" data-accent={accent} aria-busy={loading || undefined} onPointerMove={aoMover}>
      <div className="kpi-card__top">
        <span className="kpi-card__label">
          {label}
          {sample && <span className="kpi-card__sample-tag">exemplo</span>}
        </span>
        {icon && (
          <span className="kpi-card__icon">
            <KpiIcon name={icon} />
          </span>
        )}
      </div>

      {loading ? (
        <span className="kpi-card__skeleton" aria-hidden="true" />
      ) : (
        <strong className="kpi-card__value">{formatValue(animado)}</strong>
      )}

      <div className="kpi-card__foot">
        <div className="kpi-card__foot-text">
          {temVariacao && (
            <span className={`kpi-card__variation${positiva ? ' is-positive' : ' is-negative'}`}>
              <TrendIcon up={positiva} />
              {formatSignedPercent(variation)}
            </span>
          )}
          {comparativo && <span className="kpi-card__comparativo">{comparativo}</span>}
        </div>
        {!loading && <Sparkline values={trend} />}
      </div>
    </article>
  )
}

export default KpiCard