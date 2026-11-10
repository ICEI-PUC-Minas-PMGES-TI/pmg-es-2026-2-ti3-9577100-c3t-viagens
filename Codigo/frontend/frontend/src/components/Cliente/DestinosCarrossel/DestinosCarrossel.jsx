import { useEffect, useRef, useState } from 'react'
import { urlFotoDestino } from '../../../services/conteudoDestinos'
import { tomDoDestino } from '../../../utils/destino'
import './DestinosCarrossel.css'

const INTERVALO_MS = 5500
// Quantos pixels o dedo/mouse precisa arrastar para virar o slide.
const LIMIAR_ARRASTO = 45
// Só os slides até esta distância do centro aparecem; os demais ficam escondidos atrás.
const ALCANCE = 2

function Icone({ nome }) {
  const caminhos = {
    esquerda: 'M14.5 6l-6 6 6 6',
    direita: 'M9.5 6l6 6-6 6',
    pausar: 'M9 6v12M15 6v12',
    tocar: 'M8 5.5v13l10.5-6.5L8 5.5Z',
    seta: 'M5 12h14M13 6l6 6-6 6',
    pin: 'M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Zm0-8.3a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z',
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d={caminhos[nome]}
        fill={nome === 'tocar' ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Carrossel "coverflow" dos destinos: o destino em foco fica grande no centro e os vizinhos
 * recuam em perspectiva, com a foto do destino desfocada como pano de fundo do palco.
 *
 *  - setas, pontos, teclado (← → Home End) e arrastar/deslizar com o dedo ou o mouse;
 *  - rotação automática com barra de progresso (pausa ao passar o mouse, ao focar, e no botão
 *    de pausa; já começa desligada para quem prefere menos movimento);
 *  - clicar num vizinho o traz para o centro; clicar no destino central (ou no botão) abre o guia
 *    do destino (modal), e o carrossel acompanha o destino consultado (ex.: link
 *    /destinos?destino=Lisboa já centraliza Lisboa).
 *
 * Destino sem foto usa um degradê próprio com a inicial como marca d'água.
 *
 * Props: destinos [{ id, destino, fotoUrl }], carregando, buscando (consulta em andamento),
 * ativoNome (nome do destino consultado, em minúsculas, ou null) e onEscolher(nome).
 */
function DestinosCarrossel({ destinos, carregando = false, buscando = false, ativoNome = null, onEscolher }) {
  const total = destinos.length

  const [indice, setIndice] = useState(0)
  const [auto, setAuto] = useState(
    () => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [sobMouse, setSobMouse] = useState(false)
  const [comFoco, setComFoco] = useState(false)

  const arrasto = useRef({ x: null, moveu: false })
  // Posição de cada slide no render anterior: serve para detectar o slide que "dá a volta" no carrossel.
  const anteriores = useRef([])

  const tocando = auto && !sobMouse && !comFoco && total > 1

  function irPara(alvo) {
    if (total === 0) return
    setIndice(((alvo % total) + total) % total)
  }

  // Rotação automática: um temporizador por slide (recomeça a cada troca).
  useEffect(() => {
    if (!tocando) return undefined
    const temporizador = setTimeout(() => setIndice((atual) => (atual + 1) % total), INTERVALO_MS)
    return () => clearTimeout(temporizador)
  }, [tocando, indice, total])

  // O destino exibido embaixo (por clique ou por link) vem para o centro do carrossel.
  useEffect(() => {
    if (!ativoNome) return
    const posicao = destinos.findIndex((item) => item.destino.toLowerCase() === ativoNome)
    if (posicao >= 0) setIndice(posicao)
  }, [ativoNome, destinos])

  // Se a lista encolher, o índice não pode apontar para fora.
  useEffect(() => {
    if (total > 0 && indice >= total) setIndice(0)
  }, [total, indice])

  /** Distância (com sinal) de cada slide até o centro, pelo caminho mais curto do círculo. */
  function deslocamento(i) {
    let distancia = (((i - indice) % total) + total) % total
    if (distancia > total / 2) distancia -= total
    return distancia
  }

  useEffect(() => {
    anteriores.current = destinos.map((_, i) => deslocamento(i))
  })

  function aoApertar(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    arrasto.current = { x: event.clientX, moveu: false }
  }

  function aoSoltar(event) {
    const { x } = arrasto.current
    if (x == null) return
    const delta = event.clientX - x
    arrasto.current.x = null
    if (Math.abs(delta) > LIMIAR_ARRASTO) {
      arrasto.current.moveu = true
      irPara(indice + (delta < 0 ? 1 : -1))
    }
  }

  // Depois de arrastar, o "click" que o navegador dispara não deve abrir o destino.
  function aoClicarCaptura(event) {
    if (!arrasto.current.moveu) return
    arrasto.current.moveu = false
    event.stopPropagation()
    event.preventDefault()
  }

  function aoTeclar(event) {
    const teclas = {
      ArrowLeft: () => irPara(indice - 1),
      ArrowRight: () => irPara(indice + 1),
      Home: () => irPara(0),
      End: () => irPara(total - 1),
    }
    const acao = teclas[event.key]
    if (!acao) return
    event.preventDefault()
    acao()
  }

  /** Brilho que acompanha o ponteiro por cima do cartão central. */
  function moverBrilho(event) {
    const caixa = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', ((event.clientX - caixa.left) / caixa.width).toFixed(3))
    event.currentTarget.style.setProperty('--my', ((event.clientY - caixa.top) / caixa.height).toFixed(3))
  }

  function aoClicarSlide(i, distancia) {
    if (distancia !== 0) {
      irPara(i)
      return
    }
    setAuto(false)
    if (!buscando) onEscolher(destinos[i].destino)
  }

  if (carregando) {
    return (
      <section className="dc dc--carregando" aria-busy="true" aria-label="Carregando destinos">
        <div className="dc__head">
          <div>
            <span className="dc__eyebrow">Explore os destinos</span>
            <h3 className="dc__titulo">Preparando sua próxima viagem…</h3>
          </div>
        </div>
        <div className="dc__viewport">
          {[-1, 0, 1].map((posicao) => (
            <div key={posicao} className="dc__slide" style={{ '--off': posicao, '--abs': Math.abs(posicao), zIndex: 3 - Math.abs(posicao) }}>
              <div className="dc__card dc__card--esqueleto" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (total === 0) return null

  const atual = destinos[Math.min(indice, total - 1)]

  return (
    <section
      className="dc"
      style={{ '--ms': `${INTERVALO_MS}ms` }}
      aria-roledescription="carrossel"
      aria-label="Destinos com informações cadastradas"
      onPointerEnter={() => setSobMouse(true)}
      onPointerLeave={() => setSobMouse(false)}
      onFocus={() => setComFoco(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setComFoco(false)
      }}
    >
      {/* Pano de fundo: a foto do destino em foco, desfocada, com transição suave entre eles. */}
      <div className="dc__bg" aria-hidden="true">
        {destinos.map((item, i) => {
          const foto = urlFotoDestino(item.fotoUrl)
          return (
            <div
              key={item.id}
              className={`dc__bg-item${i === indice ? ' is-on' : ''}`}
              data-tom={tomDoDestino(item.destino)}
              style={foto ? { backgroundImage: `url(${JSON.stringify(foto)})` } : undefined}
            />
          )
        })}
      </div>

      <header className="dc__head">
        <div>
          <span className="dc__eyebrow">Explore os destinos</span>
          <h3 className="dc__titulo">Para onde vamos?</h3>
        </div>
        {total > 1 && (
          <button
            type="button"
            className="dc__pausa"
            onClick={() => setAuto((valor) => !valor)}
            aria-label={auto ? 'Pausar a rotação automática' : 'Iniciar a rotação automática'}
          >
            <Icone nome={auto ? 'pausar' : 'tocar'} />
          </button>
        )}
      </header>

      <div
        className="dc__viewport"
        tabIndex={0}
        role="group"
        aria-label="Use as setas do teclado para navegar entre os destinos"
        onKeyDown={aoTeclar}
        onPointerDown={aoApertar}
        onPointerUp={aoSoltar}
        onPointerCancel={() => {
          arrasto.current.x = null
        }}
        onClickCapture={aoClicarCaptura}
      >
        {destinos.map((item, i) => {
          const distancia = deslocamento(i)
          const abs = Math.abs(distancia)
          const centro = distancia === 0
          const anterior = anteriores.current[i]
          // Slide que cruzou o carrossel de um lado ao outro: reposiciona sem animar, para não "voar" pela tela.
          const salto = anterior !== undefined && anterior * distancia < 0 && Math.abs(anterior) > 1 && abs > 1
          const foto = urlFotoDestino(item.fotoUrl)

          return (
            <div
              key={item.id}
              className={`dc__slide${centro ? ' is-centro' : ''}`}
              style={{ '--off': distancia, '--abs': abs, zIndex: total - abs }}
              data-oculto={abs > ALCANCE ? '' : undefined}
              data-salto={salto ? '' : undefined}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${total}`}
              aria-hidden={abs > ALCANCE ? true : undefined}
            >
              <button
                type="button"
                className="dc__card"
                data-tom={tomDoDestino(item.destino)}
                tabIndex={centro ? 0 : -1}
                aria-label={centro ? `Ver informações de ${item.destino}` : `Ir para ${item.destino}`}
                onClick={() => aoClicarSlide(i, distancia)}
                onPointerMove={centro ? moverBrilho : undefined}
              >
                <span className="dc__inicial" aria-hidden="true">
                  {item.destino.charAt(0).toUpperCase()}
                </span>
                {foto && (
                  <img
                    className="dc__foto"
                    src={foto}
                    alt=""
                    loading={abs <= ALCANCE ? 'eager' : 'lazy'}
                    draggable="false"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                )}
                <span className="dc__brilho" aria-hidden="true" />
                <span className="dc__card-info">
                  <span className="dc__card-tag">
                    <Icone nome="pin" /> Destino
                  </span>
                  <span className="dc__card-nome">{item.destino}</span>
                </span>
              </button>
            </div>
          )
        })}

        {total > 1 && (
          <>
            <button type="button" className="dc__seta dc__seta--esq" onClick={() => irPara(indice - 1)} aria-label="Destino anterior">
              <Icone nome="esquerda" />
            </button>
            <button type="button" className="dc__seta dc__seta--dir" onClick={() => irPara(indice + 1)} aria-label="Próximo destino">
              <Icone nome="direita" />
            </button>
          </>
        )}
      </div>

      <div className="dc__info">
        <div key={indice} className="dc__info-txt">
          <span className="dc__num">
            {String(indice + 1).padStart(2, '0')}
            <small> / {String(total).padStart(2, '0')}</small>
          </span>
          <h4 className="dc__nome">{atual.destino}</h4>
          <p className="dc__desc">Documentos, vistos e dicas para a sua viagem.</p>
        </div>
        <button
          type="button"
          className="dc__cta"
          disabled={buscando}
          onClick={() => {
            setAuto(false)
            onEscolher(atual.destino)
          }}
        >
          {buscando ? (
            'Abrindo o guia…'
          ) : (
            <>
              Abrir guia do destino{' '}
              <span className="dc__cta-seta">
                <Icone nome="seta" />
              </span>
            </>
          )}
        </button>
      </div>

      {total > 1 && total <= 10 && (
        <div className="dc__pontos" role="tablist" aria-label="Escolher destino">
          {destinos.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={i === indice}
              aria-label={`Ver ${item.destino}`}
              className={`dc__ponto${i === indice ? ' is-ativo' : ''}`}
              onClick={() => irPara(i)}
            >
              <span className="dc__ponto-barra">
                {i === indice && <span key={`${indice}-${tocando}`} className={`dc__ponto-fill${tocando ? '' : ' is-parado'}`} />}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Anuncia a troca de destino para leitores de tela. */}
      <p className="dc__sr" aria-live="polite">
        {`Destino ${indice + 1} de ${total}: ${atual.destino}`}
      </p>
    </section>
  )
}

export default DestinosCarrossel