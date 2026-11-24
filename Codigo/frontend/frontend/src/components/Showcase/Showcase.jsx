import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../Reveal/Reveal'
import { useTrechoDestino, useVitrineDestinos } from '../../hooks/useVitrineDestinos'
import './Showcase.css'

const ATRASO_HOVER_MS = 90

const Seta = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

/** Conteúdo do painel aberto. Destinos da API mostram um trecho do guia; os editoriais, a legenda. */
function CorpoDestino({ item, daApi }) {
  const trecho = useTrechoDestino(item, daApi)

  if (!daApi) {
    return (
      <>
        <span className="panel__tag">{item.tag}</span>
        <h3>
          {item.place}
          <span>{item.country}</span>
        </h3>
        <p>{item.caption}</p>
        <span className="panel__season">{item.season}</span>
      </>
    )
  }

  return (
    <>
      <span className="panel__tag">{trecho?.tag ?? 'Destino C3T'}</span>
      <h3>{item.place}</h3>
      <p>
        {trecho?.texto ??
          (trecho === undefined
            ? 'Carregando informações do destino…'
            : 'Consulte os documentos, vistos e dicas para este destino.')}
      </p>
      <Link className="home-link home-link--light" to={`/destinos?destino=${encodeURIComponent(item.place)}`}>
        Ver requisitos e dicas completos
        <Seta />
      </Link>
    </>
  )
}

/**
 * Vitrine da home: os destinos cadastrados pelo Administrador (foto de capa + trecho do conteúdo)
 * viram painéis verticais em forma de "janela". O painel ativo se expande e revela o texto.
 * Só se nenhum destino estiver cadastrado, ou se a API falhar, cai na seleção editorial de
 * src/data/showcase.js, para a página inicial nunca ficar vazia.
 *
 * Sem rotação automática de propósito: conteúdo que se move sozinho, sem pausa, fere a WCAG 2.2.2.
 */
function Showcase() {
  const { itens, daApi } = useVitrineDestinos()
  const [ativo, setAtivo] = useState(0)
  const temporizador = useRef(null)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  // Hover com pequena "intenção": evita abrir painéis ao só atravessar o mouse pela fileira.
  const abrirComHover = (indice) => (event) => {
    if (event.pointerType !== 'mouse') return
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setAtivo(indice), ATRASO_HOVER_MS)
  }
  const cancelarHover = () => clearTimeout(temporizador.current)

  const intro = daApi
    ? 'Conheça os destinos que a C3T atende e veja o que você precisa saber antes de viajar: documentos, vistos e dicas.'
    : 'Uma seleção de cenas reais dos roteiros que montamos, para você sentir o destino antes de decidir a próxima viagem.'

  return (
    <section className="vitrine" id="destinos" aria-labelledby="vitrine-titulo">
      <div className="container container--wide">
        <div className="vitrine__head">
          <Reveal>
            <span className="home-eyebrow home-eyebrow--dark">Vitrine C3T</span>
            <h2 id="vitrine-titulo">
              Cada destino tem um jeito próprio de ser <em>vivido</em>
            </h2>
          </Reveal>

          <Reveal className="vitrine__aside" delay={140}>
            <p>{intro}</p>
            <Link to="/destinos" className="home-link home-link--light">
              Ver todos os destinos
              <Seta />
            </Link>
          </Reveal>
        </div>

        {!itens ? (
          <div className="vitrine__panels" aria-busy="true" aria-label="Carregando destinos">
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className={`panel panel--skeleton${n === 0 ? ' is-active' : ''}`} />
            ))}
          </div>
        ) : (
          <ul className="vitrine__panels">
            {itens.map((item, indice) => {
              const aberto = indice === ativo
              const corpoId = `painel-corpo-${indice}`
              return (
                <li
                  key={item.key ?? item.place}
                  className={`panel${aberto ? ' is-active' : ''}`}
                  onPointerEnter={abrirComHover(indice)}
                  onPointerLeave={cancelarHover}
                >
                  {item.img ? (
                    <img
                      className="panel__img"
                      src={item.img}
                      alt={aberto ? item.alt : ''}
                      loading={indice < 2 ? 'eager' : 'lazy'}
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="panel__placeholder" aria-hidden="true">
                      <span>{item.place.charAt(0).toUpperCase()}</span>
                    </div>
                  )}
                  <div className="panel__veil" aria-hidden="true" />

                  <button
                    type="button"
                    className="panel__trigger"
                    aria-expanded={aberto}
                    aria-controls={corpoId}
                    onClick={() => setAtivo(indice)}
                  >
                    <span className="sr-only">
                      {aberto ? 'Destino aberto: ' : 'Abrir destino: '}
                      {item.place}
                      {item.country ? `, ${item.country}` : ''}
                    </span>
                  </button>

                  {/* rótulo vertical do painel fechado */}
                  <span className="panel__label" aria-hidden="true">
                    <b>{String(indice + 1).padStart(2, '0')}</b>
                    <span>{item.place}</span>
                  </span>

                  <div className="panel__body" id={corpoId} inert={!aberto}>
                    <CorpoDestino item={item} daApi={daApi} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default Showcase