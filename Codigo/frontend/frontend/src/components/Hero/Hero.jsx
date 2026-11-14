import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FACTS } from '../../data/stats'
import { useContagem } from '../../hooks/useContagem'
import { useInView } from '../../hooks/useInView'
import { useVitrineDestinos } from '../../hooks/useVitrineDestinos'
import './Hero.css'

const FOTO_HERO =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1600&auto=format&fit=crop'

const Seta = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

/** Número que sobe até o valor-alvo quando o bloco entra na tela (respeita prefers-reduced-motion). */
function Fato({ valor, sufixo, rotulo }) {
  const ref = useRef(null)
  const visivel = useInView(ref, { threshold: 0.6 })
  const numero = useContagem(visivel ? valor : 0, 1400)

  return (
    <div className="hero__fact" ref={ref}>
      <dt>
        <span aria-hidden="true">
          {numero}
          {sufixo}
        </span>
        {/* leitores de tela recebem o valor final, sem a contagem intermediária */}
        <span className="sr-only">
          {valor}
          {sufixo}
        </span>
      </dt>
      <dd>{rotulo}</dd>
    </div>
  )
}

function Hero() {
  const heroRef = useRef(null)
  const navigate = useNavigate()
  const [destino, setDestino] = useState('')
  const { itens, daApi } = useVitrineDestinos()

  // Sugestões reais: só destinos cadastrados pelo Administrador (têm conteúdo para consultar).
  const sugestoes = daApi && itens ? itens.slice(0, 4) : []

  // Paralaxe sutil da foto da janela (desligada com prefers-reduced-motion).
  useEffect(() => {
    const hero = heroRef.current
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    let quadro = 0
    const atualizar = () => {
      quadro = 0
      const y = Math.min(window.scrollY, window.innerHeight)
      hero.style.setProperty('--py', (y * 0.14).toFixed(1))
    }
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar)
    }
    window.addEventListener('scroll', agendar, { passive: true })
    return () => {
      cancelAnimationFrame(quadro)
      window.removeEventListener('scroll', agendar)
    }
  }, [])

  const consultar = (event) => {
    event.preventDefault()
    const nome = destino.trim()
    navigate(nome ? `/destinos?destino=${encodeURIComponent(nome)}` : '/destinos')
  }

  return (
    <section className="hero" ref={heroRef} aria-labelledby="hero-titulo">
      <div className="hero__glow" aria-hidden="true" />

      <div className="hero__main container container--wide">
        <div className="hero__text">
          <span className="home-eyebrow home-eyebrow--dark hero__eyebrow">Agência de viagens sob medida</span>

          <h1 id="hero-titulo" className="hero__title">
            <span className="hero__line">
              <span>Viagens conduzidas</span>
            </span>
            <span className="hero__line">
              <span>
                com <em>atenção real.</em>
              </span>
            </span>
          </h1>

          <p className="hero__lead">
            A C3T Viagens transforma pesquisa, comparação e reserva em um processo simples, com um especialista
            acompanhando cada etapa da sua próxima viagem.
          </p>

          <div className="hero__actions">
            <Link to="/reserva" className="btn btn--light btn--lg">
              Planejar minha viagem
              <Seta />
            </Link>
            <a href="#como-funciona" className="home-link home-link--light">
              Como funciona
              <Seta />
            </a>
          </div>

          <form className="finder" onSubmit={consultar} role="search" aria-label="Consultar um destino">
            <label className="finder__label" htmlFor="hero-destino">
              Já tem um destino em mente? Consulte documentos, vistos e dicas.
            </label>
            <div className="finder__field">
              <svg className="finder__icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5" />
              </svg>
              <input
                id="hero-destino"
                type="search"
                name="destino"
                autoComplete="off"
                maxLength={120}
                placeholder="Para onde você quer ir?"
                value={destino}
                onChange={(event) => setDestino(event.target.value)}
              />
              <button type="submit" className="finder__submit">
                Consultar
                <Seta />
              </button>
            </div>

            {sugestoes.length > 0 && (
              <ul className="finder__chips" aria-label="Destinos com informações disponíveis">
                {sugestoes.map((item) => (
                  <li key={item.key}>
                    <Link to={`/destinos?destino=${encodeURIComponent(item.place)}`}>{item.place}</Link>
                  </li>
                ))}
              </ul>
            )}
          </form>
        </div>

        <figure className="hero__window">
          <div className="hero__orbit" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
            </svg>
          </div>
          <div className="hero__frame" aria-hidden="true" />
          <div className="hero__photo">
            <img
              src={FOTO_HERO}
              alt="Falésia de Uluwatu sobre o mar, em Bali"
              fetchPriority="high"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
            <div className="hero__shade" aria-hidden="true" />
          </div>
          <figcaption className="hero__caption">
            <span aria-hidden="true" />
            Uluwatu, Bali
          </figcaption>
        </figure>
      </div>

      <div className="hero__facts">
        <dl className="hero__facts-inner container container--wide">
          {FACTS.map((fato) => (
            <Fato key={fato.rotulo} {...fato} />
          ))}
        </dl>
      </div>
    </section>
  )
}

export default Hero