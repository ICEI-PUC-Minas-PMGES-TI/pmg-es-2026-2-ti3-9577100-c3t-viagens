import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../Reveal/Reveal'
import { STEPS } from '../../data/steps'
import { useScrollProgress } from '../../hooks/useScrollProgress'
import './Process.css'

/**
 * "Como funciona": as três etapas ficam ao longo de uma rota. Conforme a leitura avança, o trecho
 * percorrido é preenchido e um avião desce pela linha; cada etapa alcançada acende. O texto de
 * todas as etapas está sempre no DOM (com movimento reduzido, a rota aparece completa).
 */
function Process() {
  const rota = useRef(null)
  const itens = useRef([])
  const [alcancadas, setAlcancadas] = useState(0)

  useScrollProgress(rota, {
    start: 0.72,
    end: 0.45,
    onProgress: () => {
      const lista = rota.current
      if (!lista) return
      // etapa "alcançada" = o marcador dela já passou de 62% da altura da janela
      const limite = window.innerHeight * 0.62
      const total = itens.current.filter((li) => li && li.getBoundingClientRect().top + 28 < limite).length
      setAlcancadas((atual) => (atual === total ? atual : total))
    },
  })

  return (
    <section className="process" id="como-funciona" aria-labelledby="process-titulo">
      <div className="container container--wide process__grid">
        <div className="process__intro">
          <Reveal>
            <span className="home-eyebrow">Passo a passo</span>
            <h2 id="process-titulo">
              Como <em>funciona</em>
            </h2>
            <p>Três momentos, uma mesma equipe ao seu lado, da primeira conversa até a volta para casa.</p>
            <Link to="/reserva" className="home-link">
              Começar pelo passo 1
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </Reveal>
        </div>

        <ol className="process__route" ref={rota}>
          <span className="process__track" aria-hidden="true" />
          <span className="process__fill" aria-hidden="true" />
          <span className="process__plane" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
            </svg>
          </span>

          {STEPS.map((step, index) => (
            <li
              key={step.title}
              ref={(el) => {
                itens.current[index] = el
              }}
              className={`process__step${index < alcancadas ? ' is-reached' : ''}`}
            >
              <span className="process__marker" aria-hidden="true" />
              <span className="process__number" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="process__copy">
                <h3>
                  <span className="sr-only">Passo {index + 1}: </span>
                  {step.title}
                </h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default Process