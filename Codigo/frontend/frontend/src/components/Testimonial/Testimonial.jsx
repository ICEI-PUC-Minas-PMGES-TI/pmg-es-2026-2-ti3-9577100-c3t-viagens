import { useEffect, useState } from 'react'
import { GOOGLE_PROFILE, TESTIMONIALS } from '../../data/testimonials'
import Reveal from '../Reveal/Reveal'
import './Testimonial.css'

const AUTOPLAY_MS = 7000
const MAX_CHARS = 320

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function truncate(text) {
  if (text.length <= MAX_CHARS) return text
  return `${text.slice(0, MAX_CHARS).replace(/\s+\S*$/, '')}…`
}

function Estrelas({ nota }) {
  return (
    <div className="voices__stars" role="img" aria-label={`Nota ${nota} de 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 20 20" aria-hidden="true" className={i < nota ? 'is-filled' : undefined}>
          <path d="M10 1.3l2.7 5.6 6.1.7-4.5 4.2 1.2 6.1L10 14.8l-5.5 3.1 1.2-6.1-4.5-4.2 6.1-.7z" />
        </svg>
      ))}
    </div>
  )
}

const prefereMovimentoReduzido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Depoimentos: uma citação grande por vez, com a lista de viajantes ao lado como índice.
 * A troca automática (7 s) tem botão de pausa visível (WCAG 2.2.2), para quando o mouse ou o foco
 * está na seção e fica desligada por padrão com prefers-reduced-motion.
 */
function Testimonial() {
  const [index, setIndex] = useState(0)
  const [rodando, setRodando] = useState(() => !prefereMovimentoReduzido())
  const [interagindo, setInteragindo] = useState(false)

  const items = TESTIMONIALS.map((t) => ({ ...t, key: t.name, quote: truncate(t.quote) }))
  const total = items.length
  const atual = items[index % total]
  const automatico = rodando && !interagindo

  useEffect(() => {
    if (!automatico) return undefined
    const id = setTimeout(() => setIndex((i) => (i + 1) % total), AUTOPLAY_MS)
    return () => clearTimeout(id)
  }, [automatico, index, total])

  const irPara = (i) => setIndex(((i % total) + total) % total)

  return (
    <section
      className="voices"
      id="depoimentos"
      aria-labelledby="voices-titulo"
      onMouseEnter={() => setInteragindo(true)}
      onMouseLeave={() => setInteragindo(false)}
      onFocus={() => setInteragindo(true)}
      onBlur={() => setInteragindo(false)}
    >
      <div className="container container--wide voices__grid">
        <div className="voices__side">
          <Reveal>
            <span className="home-eyebrow">Depoimentos</span>
            <h2 id="voices-titulo">
              O que dizem nossos <em>viajantes</em>
            </h2>

            {GOOGLE_PROFILE.url && (
              <a className="voices__google" href={GOOGLE_PROFILE.url} target="_blank" rel="noopener noreferrer">
                {GOOGLE_PROFILE.rating && <strong>{String(GOOGLE_PROFILE.rating).replace('.', ',')}</strong>}
                <span>
                  {GOOGLE_PROFILE.total ? `${GOOGLE_PROFILE.total} avaliações no ` : 'Avaliações no '}
                  Google
                </span>
              </a>
            )}
          </Reveal>

          <ul className="voices__index" aria-label="Escolher depoimento por viajante">
            {items.map((item, i) => (
              <li key={item.key}>
                <button
                  type="button"
                  aria-current={i === index ? 'true' : undefined}
                  aria-controls="voices-painel"
                  className={i === index ? 'is-active' : undefined}
                  onClick={() => irPara(i)}
                >
                  <span className="voices__index-n" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="voices__index-name">{item.name}</span>
                  {i === index && automatico && <span className="voices__progress" key={index} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <figure
          className="voices__stage"
          id="voices-painel"
          aria-live={rodando ? 'off' : 'polite'}
        >
          <span className="voices__mark" aria-hidden="true">
            “
          </span>

          <div key={index} className="voices__content">
            <Estrelas nota={atual.rating} />
            <blockquote>
              <p>{atual.quote}</p>
            </blockquote>
            <figcaption>
              <span className="voices__avatar" aria-hidden="true">
                {atual.photo ? <img src={atual.photo} alt="" referrerPolicy="no-referrer" /> : initials(atual.name)}
              </span>
              <span className="voices__author">
                <strong>{atual.name}</strong>
                {atual.role}
              </span>
            </figcaption>
          </div>

          <div className="voices__controls">
            <span className="voices__count" aria-hidden="true">
              {String((index % total) + 1).padStart(2, '0')} <i>/</i> {String(total).padStart(2, '0')}
            </span>

            <div className="voices__buttons">
              <button
                type="button"
                onClick={() => setRodando((r) => !r)}
                aria-label={rodando ? 'Pausar troca automática' : 'Retomar troca automática'}
                aria-pressed={!rodando}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {rodando ? <path d="M9 6v12M15 6v12" /> : <path d="M8 5.5v13l11-6.5z" />}
                </svg>
              </button>
              <button type="button" onClick={() => irPara(index - 1)} aria-label="Depoimento anterior">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 4l-8 8 8 8" />
                </svg>
              </button>
              <button type="button" onClick={() => irPara(index + 1)} aria-label="Próximo depoimento">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 4l8 8-8 8" />
                </svg>
              </button>
            </div>
          </div>
        </figure>
      </div>
    </section>
  )
}

export default Testimonial