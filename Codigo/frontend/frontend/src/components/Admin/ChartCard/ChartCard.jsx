import { useSpotlight } from '../../../hooks/useSpotlight'
import './ChartCard.css'

/**
 * Card padrão para envolver um gráfico ou lista, com título, subtítulo, área de
 * ações/legenda (`legend`) e rodapé opcional (`footer`). `sample` marca o card como
 * dado de exemplo — usado nos widgets cujo dado ainda não existe no banco —
 * para não passar informação inventada por dado real.
 */
function ChartCard({ title, subtitle, legend, span, sample, footer, children }) {
  const aoMover = useSpotlight()
  return (
    <section className={`chart-card${span ? ` chart-card--${span}` : ''}`} onPointerMove={aoMover}>
      <header className="chart-card__head">
        <div className="chart-card__titles">
          <h3>
            {title}
            {sample && <span className="chart-card__sample-tag">dado de exemplo</span>}
          </h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {legend && <div className="chart-card__legend">{legend}</div>}
      </header>
      <div className="chart-card__body">{children}</div>
      {footer && <footer className="chart-card__footer">{footer}</footer>}
    </section>
  )
}

export default ChartCard