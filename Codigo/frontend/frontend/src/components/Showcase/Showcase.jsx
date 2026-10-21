import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SHOWCASE } from '../../data/showcase'
import { buscarConteudoDestino, listarDestinosComConteudo, urlFotoDestino } from '../../services/conteudoDestinos'
import './Showcase.css'

const AUTOPLAY_MS = 6000
// Pequenas rotações fixas para dar o efeito de pilha de fotos "espalhadas".
const TILTS = [-5, 4, -6, 5, -4]
// A vitrine mostra no máximo estes destinos; a lista completa fica em /destinos.
const LIMITE_DESTINOS = 8
const TRECHO_MAX = 190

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

/** Encurta o texto cadastrado pelo admin, cortando numa palavra inteira. */
function resumir(texto) {
  const limpo = texto.replace(/\s+/g, ' ').trim()
  if (limpo.length <= TRECHO_MAX) return limpo
  const corte = limpo.lastIndexOf(' ', TRECHO_MAX)
  return `${limpo.slice(0, corte > 100 ? corte : TRECHO_MAX)}…`
}

/** Escolhe o texto mais convidativo do conteúdo do destino: dicas, depois vistos, depois documentos. */
function trechoDoConteudo(conteudo) {
  if (conteudo.dicas?.trim()) return { tag: 'Dicas para a viagem', texto: resumir(conteudo.dicas) }
  if (conteudo.vistos?.trim()) return { tag: 'Vistos e entrada', texto: resumir(conteudo.vistos) }
  if (conteudo.requisitosDocumentais?.trim()) {
    return { tag: 'Documentos necessários', texto: resumir(conteudo.requisitosDocumentais) }
  }
  return null
}

/** Lista da API -> itens da vitrine. Destinos com foto vêm primeiro (a pilha de fotos fica mais bonita). */
function itensDaApi(lista) {
  const itens = lista.map((destino) => ({
    key: `api-${destino.id}`,
    id: destino.id,
    place: destino.destino,
    img: urlFotoDestino(destino.fotoUrl),
    alt: `Foto de ${destino.destino}`,
  }))
  return [...itens.filter((i) => i.img), ...itens.filter((i) => !i.img)].slice(0, LIMITE_DESTINOS)
}

/**
 * Vitrine da home: mostra os destinos cadastrados pelo Administrador (foto de capa + um trecho do
 * conteúdo), vindos da API. Só se nenhum destino estiver cadastrado, ou se a API falhar, cai na
 * seleção editorial de src/data/showcase.js, para a página inicial nunca ficar vazia.
 */
function Showcase() {
  const [active, setActive] = useState(0)
  const timerRef = useRef(null)

  const [itens, setItens] = useState(null) // null = carregando
  const [daApi, setDaApi] = useState(false)
  // Trecho do conteúdo de cada destino, buscado só quando ele aparece: id -> { tag, texto } | null.
  const [trechos, setTrechos] = useState({})

  const total = itens?.length ?? 0

  useEffect(() => {
    let ativo = true

    listarDestinosComConteudo()
      .then((lista) => {
        if (!ativo) return
        if (lista?.length > 0) {
          setItens(itensDaApi(lista))
          setDaApi(true)
        } else {
          setItens(SHOWCASE)
        }
      })
      .catch(() => {
        if (ativo) setItens(SHOWCASE)
      })

    return () => {
      ativo = false
    }
  }, [])

  const restartTimer = useCallback(() => {
    clearInterval(timerRef.current)
    if (total < 2) return
    timerRef.current = setInterval(() => {
      setActive((current) => (current + 1) % total)
    }, AUTOPLAY_MS)
  }, [total])

  useEffect(() => {
    restartTimer()
    return () => clearInterval(timerRef.current)
  }, [restartTimer])

  const current = itens?.[active]

  useEffect(() => {
    if (!daApi || !current || trechos[current.id] !== undefined) return undefined
    let ativo = true

    buscarConteudoDestino(current.place)
      .then((conteudo) => ativo && setTrechos((atual) => ({ ...atual, [current.id]: trechoDoConteudo(conteudo) })))
      .catch(() => ativo && setTrechos((atual) => ({ ...atual, [current.id]: null })))

    return () => {
      ativo = false
    }
  }, [daApi, current, trechos])

  const goTo = (index) => {
    setActive(((index % total) + total) % total)
    restartTimer()
  }

  const head = (
    <div className="showcase__head">
      <span className="showcase__eyebrow">Vitrine C3T</span>
      <h2>Cada destino tem um jeito próprio de ser vivido</h2>
      <p>
        {daApi
          ? 'Conheça os destinos que a C3T atende e veja o que você precisa saber antes de viajar: documentos, vistos e dicas.'
          : 'Uma seleção de cenas reais dos roteiros que montamos, para você sentir o destino antes de decidir a próxima viagem.'}
      </p>
    </div>
  )

  if (!itens) {
    return (
      <section className="showcase" id="destinos">
        <div className="container container--wide">
          {head}
          <div className="showcase__skeleton" aria-busy="true" aria-label="Carregando destinos">
            <div className="showcase__skeleton-card" />
            <div className="showcase__skeleton-lines">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      </section>
    )
  }

  const trecho = daApi ? trechos[current.id] : null
  const carregandoTrecho = daApi && trechos[current.id] === undefined

  return (
    <section className="showcase" id="destinos">
      <div className="container container--wide">
        {head}

        <div className="showcase__stage">
          <div className="showcase__stack">
            {itens.map((item, index) => (
              <figure
                key={item.key ?? item.place}
                className="showcase__card"
                style={cardStyle(index, active, total)}
                aria-hidden={index !== active}
              >
                {item.img ? (
                  <img
                    src={item.img}
                    alt={item.alt}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <div className="showcase__placeholder">
                    <span aria-hidden="true">{item.place.charAt(0).toUpperCase()}</span>
                    <strong>{item.place}</strong>
                  </div>
                )}
              </figure>
            ))}
            <span className="showcase__index">
              {String(active + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          </div>

          <div className="showcase__panel">
            <div key={active} className="showcase__copy">
              {daApi ? (
                <>
                  <span className="showcase__tag">{trecho?.tag ?? 'Destino C3T'}</span>
                  <h3>{current.place}</h3>
                  <p>
                    {trecho?.texto ??
                      (carregandoTrecho
                        ? 'Carregando informações do destino…'
                        : 'Consulte os documentos, vistos e dicas para este destino.')}
                  </p>
                  <Link className="showcase__season showcase__link" to={`/destinos?destino=${encodeURIComponent(current.place)}`}>
                    Ver requisitos e dicas completos →
                  </Link>
                </>
              ) : (
                <>
                  <span className="showcase__tag">{current.tag}</span>
                  <h3>
                    {current.place}
                    <span>{current.country}</span>
                  </h3>
                  <p>{current.caption}</p>
                  <span className="showcase__season">{current.season}</span>
                </>
              )}
            </div>

            {total > 1 && (
              <div className="showcase__controls">
                <div className="showcase__dots" role="tablist" aria-label="Selecionar destino">
                  {itens.map((item, index) => (
                    <button
                      key={item.key ?? item.place}
                      type="button"
                      role="tab"
                      aria-selected={index === active}
                      aria-label={`Ver ${item.place}${item.country ? `, ${item.country}` : ''}`}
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
            )}

            {daApi && (
              <Link className="showcase__all" to="/destinos">
                Ver todos os destinos
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Showcase