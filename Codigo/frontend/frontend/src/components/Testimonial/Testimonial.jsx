import { useEffect, useState } from 'react'
import { GOOGLE_PROFILE, TESTIMONIALS } from '../../data/testimonials'
import './Testimonial.css'

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

const MAX_CHARS = 320

function truncate(text) {
  if (text.length <= MAX_CHARS) return text
  return `${text.slice(0, MAX_CHARS).replace(/\s+\S*$/, '')}…`
}

function Testimonial() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const items = TESTIMONIALS.map((t) => ({
    ...t,
    key: t.name,
    quote: truncate(t.quote),
  }))

  const total = items.length
  const current = index % total

  useEffect(() => {
    if (paused) return undefined
    const id = setInterval(() => {
      setIndex((current) => (current + 1) % total)
    }, 6500)
    return () => clearInterval(id)
  }, [paused, total])

  function goTo(i) {
    setIndex(((i % total) + total) % total)
  }

  return (
    <section
      className="testimonial"
      id="depoimentos"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="testimonial__glow" aria-hidden="true" />

      <div className="container container--wide">
        <div className="testimonial__head">
          <span className="testimonial__eyebrow">Depoimentos</span>
          <h2>O que dizem nossos viajantes</h2>

          {GOOGLE_PROFILE.url && (
            <a
              className="testimonial__google"
              href={GOOGLE_PROFILE.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {GOOGLE_PROFILE.rating && (
                <strong>{String(GOOGLE_PROFILE.rating).replace('.', ',')}</strong>
              )}
              <span>
                {GOOGLE_PROFILE.total
                  ? `${GOOGLE_PROFILE.total} avaliações no `
                  : 'Avaliações no '}
                Google
              </span>
            </a>
          )}
        </div>

        <div className="testimonial__carousel">
          <button
            type="button"
            className="testimonial__arrow testimonial__arrow--prev"
            onClick={() => goTo(current - 1)}
            aria-label="Depoimento anterior"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 4l-8 8 8 8" />
            </svg>
          </button>

          <div className="testimonial__viewport">
            <div
              className="testimonial__track"
              style={{ transform: `translateX(-${current * 100}%)` }}
            >
              {items.map((item) => (
                <figure className="testimonial__slide" key={item.key}>
                  <div
                    className="testimonial__stars"
                    aria-label={`Nota ${item.rating} de 5`}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <svg
                        key={i}
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                        className={
                          i < item.rating
                            ? 'testimonial__star testimonial__star--filled'
                            : 'testimonial__star'
                        }
                      >
                        <path d="M10 1.3l2.7 5.6 6.1.7-4.5 4.2 1.2 6.1L10 14.8l-5.5 3.1 1.2-6.1-4.5-4.2 6.1-.7z" />
                      </svg>
                    ))}
                  </div>

                  <blockquote>
                    <p>{item.quote}</p>
                  </blockquote>

                  <figcaption>
                    <span className="testimonial__avatar" aria-hidden="true">
                      {item.photo ? (
                        <img src={item.photo} alt="" referrerPolicy="no-referrer" />
                      ) : (
                        initials(item.name)
                      )}
                    </span>
                    <span className="testimonial__author">
                      <strong>{item.name}</strong>
                      {item.role}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="testimonial__arrow testimonial__arrow--next"
            onClick={() => goTo(current + 1)}
            aria-label="Próximo depoimento"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 4l8 8-8 8" />
            </svg>
          </button>
        </div>

        <div className="testimonial__dots" role="tablist" aria-label="Selecionar depoimento">
          {items.map((item, i) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-label={`Ver depoimento de ${item.name}`}
              className={
                i === current
                  ? 'testimonial__dot testimonial__dot--active'
                  : 'testimonial__dot'
              }
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default Testimonial