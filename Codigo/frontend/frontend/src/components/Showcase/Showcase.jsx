import { useCallback, useEffect, useRef, useState } from 'react'
import { SHOWCASE } from '../../data/showcase'
import './Showcase.css'

const AUTOPLAY_MS = 6000
// Pequenas rotações fixas para dar o efeito de pilha de fotos "espalhadas".
const TILTS = [-5, 4, -6, 5, -4]

function cardStyle(index, active, total) {
  let distance = index - active
  if (distance < 0) distance += total

  const tilt = TILTS[index % TILTS.length]
  const hidden = distance > 2

  const rotate = distance === 0 ? 0 : tilt
  const translateX = distance === 0 ? 0 : (tilt > 0 ? 1 : -1) * distance * 10
  const translateY = distance * 14
  const scale = 1 - distance * 0.07
  const opacity = distance === 0 ? 1 : distance === 1 ? 0.85 : distance === 2 ? 0.45 : 0

  return {
    zIndex: total - distance,
    opacity,
    pointerEvents: hidden ? 'none' : undefined,
    transform: `translate(${translateX}px, ${translateY}px) rotate(${rotate}deg) scale(${scale})`,
  }
}

function Showcase() {
  const [active, setActive] = useState(0)
  const timerRef = useRef(null)
  const total = SHOWCASE.length

  const restartTimer = useCallback(() => {
    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setActive((current) => (current + 1) % total)
    }, AUTOPLAY_MS)
  }, [total])

  useEffect(() => {
    restartTimer()
    return () => clearInterval(timerRef.current)
  }, [restartTimer])

  const goTo = (index) => {
    setActive(((index % total) + total) % total)
    restartTimer()
  }

  const current = SHOWCASE[active]

  return (
    <section className="showcase" id="vitrine">
      <div className="container container--wide">
        <div className="showcase__head">
          <span className="showcase__eyebrow">Vitrine C3T</span>
          <h2>Cada destino tem um jeito próprio de ser vivido</h2>
          <p>
            Uma seleção de cenas reais dos roteiros que montamos, para você sentir o destino antes de decidir a
            próxima viagem.
          </p>
        </div>

        <div className="showcase__stage">
          <div className="showcase__stack">
            {SHOWCASE.map((item, index) => (
              <figure
                key={item.place}
                className="showcase__card"
                style={cardStyle(index, active, total)}
                aria-hidden={index !== active}
              >
                <img src={item.img} alt={item.alt} loading={index === 0 ? 'eager' : 'lazy'} />
              </figure>
            ))}
            <span className="showcase__index">
              {String(active + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          </div>

          <div className="showcase__panel">
            <div key={active} className="showcase__copy">
              <span className="showcase__tag">{current.tag}</span>
              <h3>
                {current.place}
                <span>{current.country}</span>
              </h3>
              <p>{current.caption}</p>
              <span className="showcase__season">{current.season}</span>
            </div>

            <div className="showcase__controls">
              <div className="showcase__dots" role="tablist" aria-label="Selecionar destino">
                {SHOWCASE.map((item, index) => (
                  <button
                    key={item.place}
                    type="button"
                    role="tab"
                    aria-selected={index === active}
                    aria-label={`Ver ${item.place}, ${item.country}`}
                    className={`showcase__dot${index === active ? ' is-active' : ''}`}
                    onClick={() => goTo(index)}
                  >
                    {index === active && <span key={active} className="showcase__dot-fill" />}
                  </button>
                ))}
              </div>

              <div className="showcase__arrows">
                <button type="button" aria-label="Destino anterior" onClick={() => goTo(active - 1)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </svg>
                </button>
                <button type="button" aria-label="Próximo destino" onClick={() => goTo(active + 1)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Showcase