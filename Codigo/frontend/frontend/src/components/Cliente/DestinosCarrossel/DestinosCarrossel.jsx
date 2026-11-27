import { useEffect, useRef, useState } from 'react'
import { urlFotoDestino } from '../../../services/conteudoDestinos'
import { tomDoDestino } from '../../../utils/destino'
import CarimboGuia from '../DestinoInfoModal/CarimboGuia'
import './DestinosCarrossel.css'

const INTERVALO_MS = 6000
// Quantos pixels de arrasto bastam para o gesto virar "intenção" (e o clique ser ignorado).
const LIMIAR_ARRASTO = 6
// Fração do arrasto (em largura de cartão) que precisa ser vencida para trocar de slide ao soltar.
const LIMIAR_TROCA = 0.28
// Só os slides até esta distância do centro aparecem; os demais ficam escondidos atrás.
const ALCANCE = 3
// Intervalo mínimo entre duas trocas pela roda do mouse / touchpad.
const INTERVALO_ROLAGEM_MS = 420

function Icone({ nome }) {
  const caminhos = {
    esquerda: 'M14.5 6l-6 6 6 6',
    direita: 'M9.5 6l6 6-6 6',
    pausar: 'M9 6v12M15 6v12',
    tocar: 'M8 5.5v13l10.5-6.5L8 5.5Z',
    seta: 'M5 12h14M13 6l6 6-6 6',
    pin: 'M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Zm0-8.3a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z',
    documento: 'M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5ZM14 3.5V8h4M9.5 12.5h5M9.5 16h5',
    passaporte: 'M6 4h12v16H6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM9 18h6',
    lampada: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z',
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

/** Nome do destino letra por letra, para a entrada animada (o leitor de tela lê o nome inteiro). */
function NomeAnimado({ nome }) {
  return (
    <span aria-label={nome}>
      {Array.from(nome).map((letra, i) => (
        <span key={`${letra}-${i}`} className="dc__letra" style={{ '--i': i }} aria-hidden="true">
          {letra === ' ' ? '\u00A0' : letra}
        </span>
      ))}
    </span>
  )
}

/**
 * Carrossel "coverflow" dos destinos: o destino em foco fica grande no centro, com inclinação 3D que
 * segue o ponteiro, e os vizinhos recuam em perspectiva com reflexo no "piso". A foto do destino
 * (desfocada, em movimento lento) é o pano de fundo do palco, e o nome aparece gigante, vazado, atrás.
 *
 *  - setas, pontos com progresso, teclado (← → Home End), roda do mouse/touchpad horizontal e
 *    arrastar com o dedo ou o mouse (os cartões acompanham o gesto em tempo real);
 *  - rotação automática com barra de progresso (pausa ao passar o mouse, ao focar e no botão de
 *    pausa; já começa desligada para quem prefere menos movimento);
 *  - clicar num vizinho o traz para o centro; clicar no destino central (ou no botão) abre o guia
 *    do destino (modal), e o carrossel acompanha o destino consultado (ex.: link
 *    /destinos?destino=Lisboa já centraliza Lisboa).
 *
 * Destino sem foto usa um degradê próprio com a inicial como marca d'água. O cartão central ganha uma
 * borda holográfica que gira devagar e, a cada troca, um carimbo de passaporte "bate" no canto da foto
 * (o mesmo carimbo que aparece na capa do guia, para a vitrine e o guia parecerem um só passaporte).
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
  const [arrastando, setArrastando] = useState(false)

  const palco = useRef(null)
  const arrasto = useRef({ x: null, id: null, moveu: false, largura: 160 })
  const ultimaRolagem = useRef(0)
  // Posição de cada slide no render anterior: serve para detectar o slide que "dá a volta" no carrossel.
  const anteriores = useRef([])

  const tocando = auto && !sobMouse && !comFoco && !arrastando && total > 1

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

  /** Move os cartões junto com o dedo/mouse (em "cartões", sem re-renderizar a cada pixel). */
  function definirArrasto(valor) {
    palco.current?.style.setProperty('--arrasto', valor.toFixed(3))
  }

  function aoApertar(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    arrasto.current = {
      x: event.clientX,
      id: event.pointerId,
      moveu: false,
      largura: palco.current?.querySelector('.dc__slide')?.offsetWidth ?? 160,
    }
  }

  function aoMover(event) {
    const estado = arrasto.current
    if (estado.x == null || event.pointerId !== estado.id) return
    const delta = event.clientX - estado.x
    if (!estado.moveu) {
      if (Math.abs(delta) < LIMIAR_ARRASTO) return
      estado.moveu = true
      setArrastando(true)
      // A partir daqui o gesto é um arrasto: o palco passa a receber todos os eventos do ponteiro.
      palco.current?.setPointerCapture?.(event.pointerId)
    }
    definirArrasto(delta / (estado.largura * 0.58))
  }

  function aoSoltar(event) {
    const estado = arrasto.current
    if (estado.x == null || event.pointerId !== estado.id) return
    const delta = event.clientX - estado.x
    const passos = delta / (estado.largura * 0.58)
    estado.x = null
    estado.id = null
    if (estado.moveu) {
      palco.current?.releasePointerCapture?.(event.pointerId)
      setArrastando(false)
      definirArrasto(0)
      // Arrasto longo pode pular mais de um destino; um gesto curto só troca se passou do limiar.
      const saltos = Math.abs(passos) >= LIMIAR_TROCA ? Math.max(1, Math.round(Math.abs(passos))) : 0
      if (saltos) irPara(indice + (passos < 0 ? saltos : -saltos))
    }
  }

  function aoCancelar() {
    arrasto.current.x = null
    arrasto.current.id = null
    arrasto.current.moveu = false
    setArrastando(false)
    definirArrasto(0)
  }

  // Depois de arrastar, o "click" que o navegador dispara não deve abrir o destino.
  function aoClicarCaptura(event) {
    if (!arrasto.current.moveu) return
    arrasto.current.moveu = false
    event.stopPropagation()
    event.preventDefault()
  }

  function aoRolar(event) {
    // Só o gesto horizontal (touchpad / mouse inclinável) troca de slide; a rolagem vertical segue a página.
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 12) return
    const agora = Date.now()
    if (agora - ultimaRolagem.current < INTERVALO_ROLAGEM_MS) return
    ultimaRolagem.current = agora
    irPara(indice + (event.deltaX > 0 ? 1 : -1))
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

  /** Inclinação 3D + brilho que acompanham o ponteiro sobre o cartão central. */
  function moverCartao(event) {
    const alvo = event.currentTarget
    const caixa = alvo.getBoundingClientRect()
    const x = (event.clientX - caixa.left) / caixa.width
    const y = (event.clientY - caixa.top) / caixa.height
    alvo.style.setProperty('--mx', x.toFixed(3))
    alvo.style.setProperty('--my', y.toFixed(3))
    alvo.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`)
    alvo.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`)
  }

  function soltarCartao(event) {
    const alvo = event.currentTarget
    ;['--mx', '--my', '--ry', '--rx'].forEach((nome) => alvo.style.removeProperty(nome))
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
          {[-2, -1, 0, 1, 2].map((posicao) => (
            <div
              key={posicao}
              className={`dc__slide${posicao === 0 ? ' is-centro' : ''}`}
              style={{ '--off': posicao, '--abs': Math.abs(posicao), zIndex: 5 - Math.abs(posicao) }}
            >
              <div className="dc__card dc__card--esqueleto" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (total === 0) return null

  const posicaoAtual = Math.min(indice, total - 1)
  const atual = destinos[posicaoAtual]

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
      {/* Pano de fundo: a foto do destino em foco, desfocada e em movimento lento, com transição suave entre eles. */}
      <div className="dc__bg" aria-hidden="true">
        {destinos.map((item, i) => {
          const foto = urlFotoDestino(item.fotoUrl)
          return (
            <div
              key={item.id}
              className={`dc__bg-item${i === posicaoAtual ? ' is-on' : ''}`}
              data-tom={tomDoDestino(item.destino)}
              style={foto ? { backgroundImage: `url(${JSON.stringify(foto)})` } : undefined}
            />
          )
        })}
        <span className="dc__aurora dc__aurora--a" />
        <span className="dc__aurora dc__aurora--b" />
        <span className="dc__granulado" />
      </div>

      <header className="dc__head">
        <div>
          <span className="dc__eyebrow">
            <i className="dc__eyebrow-ponto" aria-hidden="true" />
            Explore os destinos
          </span>
          <h3 className="dc__titulo">Para onde vamos?</h3>
        </div>
        {total > 1 && (
          <div className="dc__ferramentas">
            <span className="dc__contador" aria-hidden="true">
              <span key={posicaoAtual} className="dc__contador-atual">
                {String(posicaoAtual + 1).padStart(2, '0')}
              </span>
              <span className="dc__contador-total">/ {String(total).padStart(2, '0')}</span>
            </span>
            <button
              type="button"
              className="dc__pausa"
              onClick={() => setAuto((valor) => !valor)}
              aria-label={auto ? 'Pausar a rotação automática' : 'Iniciar a rotação automática'}
            >
              <Icone nome={auto ? 'pausar' : 'tocar'} />
            </button>
          </div>
        )}
      </header>

      <div
        ref={palco}
        className="dc__viewport"
        data-arrastando={arrastando ? '' : undefined}
        tabIndex={0}
        role="group"
        aria-label="Use as setas do teclado para navegar entre os destinos"
        onKeyDown={aoTeclar}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelar}
        onClickCapture={aoClicarCaptura}
        onWheel={aoRolar}
      >
        {/* Nome do destino gigante, vazado, atrás dos cartões. */}
        <div key={`fantasma-${posicaoAtual}`} className="dc__fantasma" aria-hidden="true">
          {atual.destino}
        </div>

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
                onPointerMove={centro ? moverCartao : undefined}
                onPointerLeave={centro ? soltarCartao : undefined}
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
                  <span className="dc__card-toque" aria-hidden="true">
                    Toque para abrir o guia <Icone nome="seta" />
                  </span>
                </span>
              </button>
            </div>
          )
        })}

        {/* Carimbo de passaporte que bate no canto da foto em foco a cada troca de destino. */}
        <div key={`carimbo-${posicaoAtual}`} className="dc__carimbo-area" aria-hidden="true">
          <CarimboGuia nome={atual.destino} className="dc__carimbo" />
        </div>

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
        <div key={posicaoAtual} className="dc__info-txt">
          <span className="dc__selo">Em foco</span>
          <h4 className="dc__nome">
            <NomeAnimado nome={atual.destino} />
          </h4>
          <ul className="dc__chips" aria-label="O que você encontra no guia">
            <li>
              <Icone nome="documento" /> Documentos
            </li>
            <li>
              <Icone nome="passaporte" /> Vistos
            </li>
            <li>
              <Icone nome="lampada" /> Dicas
            </li>
          </ul>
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
              aria-selected={i === posicaoAtual}
              aria-label={`Ver ${item.destino}`}
              className={`dc__ponto${i === posicaoAtual ? ' is-ativo' : ''}`}
              onClick={() => irPara(i)}
            >
              <span className="dc__ponto-barra">
                {i === posicaoAtual && (
                  <span key={`${posicaoAtual}-${tocando}`} className={`dc__ponto-fill${tocando ? '' : ' is-parado'}`} />
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      {total > 10 && (
        <div className="dc__trilha" aria-hidden="true">
          <span className="dc__trilha-fill" style={{ '--p': (posicaoAtual + 1) / total }} />
        </div>
      )}

      {/* Anuncia a troca de destino para leitores de tela. */}
      <p className="dc__sr" aria-live="polite">
        {`Destino ${posicaoAtual + 1} de ${total}: ${atual.destino}`}
      </p>
    </section>
  )
}

export default DestinosCarrossel