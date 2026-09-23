import { STEPS } from '../../data/steps'
import './Process.css'

function Process() {
  return (
    <section className="process" id="como-funciona">
      <div className="container container--wide">
        <h2>Como funciona</h2>

        <ol className="process__list">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="process__number">{String(index + 1).padStart(2, '0')}</span>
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
