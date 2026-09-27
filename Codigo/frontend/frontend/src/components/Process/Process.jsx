import { STEPS } from '../../data/steps'
import './Process.css'

function Process() {
  return (
    <section className="process" id="como-funciona">
      <div className="container container--wide">
        <span className="process__eyebrow">Passo a passo</span>
        <h2>Como funciona</h2>

        <ol className="process__list">
          {STEPS.map((step, index) => (
            <li key={step.title} className="process__item">
              <div className="process__badge">
                <span className="process__number">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default Process