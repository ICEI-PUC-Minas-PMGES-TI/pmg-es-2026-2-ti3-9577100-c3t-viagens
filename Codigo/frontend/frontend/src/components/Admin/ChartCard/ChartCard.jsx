import './ChartCard.css'

/**
 * Card branco padrão para envolver um gráfico ou lista, com título/legenda
 * opcional. `sample` marca o card como dado de exemplo — usado nos widgets
 * cujo dado ainda não existe no banco (financeiro, fornecedores, atendentes
 * etc.), para não passar informação inventada por dado real.
 */
function ChartCard({ title, subtitle, legend, span, sample, children }) {
  return (
    <section className={`chart-card${span ? ` chart-card--${span}` : ''}`}>
      <header className="chart-card__head">
        <div>
          <h3>
            {title}
            {sample && <span className="chart-card__sample-tag">dado de exemplo</span>}
          </h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {legend && <div className="chart-card__legend">{legend}</div>}
      </header>
      <div className="chart-card__body">{children}</div>
    </section>
  )
}

export default ChartCard
