import { useEffect, useRef, useState } from 'react'
import { urlFotoDestino } from '../../../services/conteudoDestinos'
import { tomDoDestino } from '../../../utils/destino'
import './DestinosCarrossel.css'

// Tempo que cada destino fica aberto antes de passar sozinho (a linha de progresso dura o mesmo tempo).
const INTERVALO_MS = 7000
// Pixels de arrasto horizontal que bastam para o gesto virar "intenção" (e o clique ser ignorado).
const LIMIAR_ARRASTO = 8
// Arrasto (em pixels) necessário para trocar de destino ao soltar.
const LIMIAR_TROCA = 48
// Intervalo mínimo entre duas trocas pela roda do mouse / touchpad.
const INTERVALO_ROLAGEM_MS = 450
// Quantos painéis aparecem ao mesmo tempo (em telas estreitas eles ficam empilhados, então cabem menos).
const VISIVEIS_LARGO = 7
const VISIVEIS_ESTREITO = 4

const CONSULTA_ESTREITA = '(max-width: 720px)'

function reduzMovimento() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Acompanha a largura da tela para decidir quantos painéis mostrar. */
function useTelaEstreita() {
  const [estreita, setEstreita] = useState(() => typeof window !== 'undefined' && window.matchMedia(CONSULTA_ESTREITA).matches)
  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_ESTREITA)
    const atualizar = () => setEstreita(consulta.matches)
    consulta.addEventListener('change', atualizar)
    return () => consulta.removeEventListener('change', atualizar)
  }, [])
  return estreita
}

function Icone({ nome }) {
  const caminhos = {
    esquerda: 'M14.5 6l-6 6 6 6',
    direita: 'M9.5 6l6 6-6 6',
    pausar: 'M9 6v12M15 6v12',
    tocar: 'M8 5.5v13l10.5-6.5L8 5.5Z',
    seta: 'M5 12h14M13 6l6 6-6 6',
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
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

const doisDigitos = (n) => String(n).padStart(2, '0')

/**
 * Carrossel dos destinos em painéis fotográficos, no estilo de uma revista de viagem: o destino em foco
 * se abre em um painel largo, com o nome em serifa grande, e os demais ficam como faixas estreitas ao
 * lado, mais escuras e dessaturadas, com o nome na vertical. Ao trocar de destino, os painéis se
 * redistribuem com uma transição suave e a foto do novo destino ganha cor.
 *
 *  - setas, teclado (← → Home End), roda do mouse/touchpad horizontal e arrastar com o dedo ou o mouse;
 *  - rotação automática guiada por uma linha fina de progresso na base do painel aberto (pausa ao passar
 *    o mouse, ao focar e no botão de pausa; já começa desligada para quem prefere menos movimento);
 *  - clicar numa faixa abre aquele destino; clicar no painel aberto abre o guia do destino (modal), e o
 *    carrossel acompanha o destino consultado (ex.: /destinos?destino=Lisboa já abre Lisboa).
 *
 * Só uma janela de painéis ao redor do destino atual fica na tela (a trilha fina embaixo mostra onde ela
 * está na lista). Destino sem foto usa um degradê próprio com a inicial como marca d'água.
 *
 * Props: destinos [{ id, destino, fotoUrl }], carregando, buscando (consulta em andamento),
 * ativoNome (nome do destino consultado, em minúsculas, ou null) e onEscolher(nome).
 */
function DestinosCarrossel({ destinos, carregando = false, buscando = false, ativoNome = null, onEscolher }) {
  const total = destinos.length
  const estreita = useTelaEstreita()

  const [indice, setIndice] = useState(0)
  const [auto, setAuto] = useState(() => !reduzMovimento())
  const [sobMouse, setSobMouse] = useState(false)
  const [comFoco, setComFoco] = useState(false)
  const [arrastando, setArrastando] = useState(false)

  const arrasto = useRef({ x: null, id: null, moveu: false })
  const ultimaRolagem = useRef(0)
  const palco = useRef(null)

  const tocando = auto && !sobMouse && !comFoco && !arrastando && total > 1

  function irPara(alvo) {
    if (total === 0) return
    setIndice(((alvo % total) + total) % total)
  }

  // O destino consultado embaixo (por clique ou por link) se abre no carrossel.
  useEffect(() => {
    if (!ativoNome) return
    const posicao = destinos.findIndex((item) => item.destino.toLowerCase() === ativoNome)
    if (posicao >= 0) setIndice(posicao)
  }, [ativoNome, destinos])

  function aoApertar(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    arrasto.current = { x: event.clientX, id: event.pointerId, moveu: false }
  }

  function aoMover(event) {
    const estado = arrasto.current
    if (estado.x == null || event.pointerId !== estado.id || estado.moveu) return
    if (Math.abs(event.clientX - estado.x) < LIMIAR_ARRASTO) return
    estado.moveu = true
    setArrastando(true)
    palco.current?.setPointerCapture?.(event.pointerId)
  }

  function aoSoltar(event) {
    const estado = arrasto.current
    if (estado.x == null || event.pointerId !== estado.id) return
    const delta = event.clientX - estado.x
    estado.x = null
    estado.id = null
    if (estado.moveu) {
      palco.current?.releasePointerCapture?.(event.pointerId)
      setArrastando(false)
      if (Math.abs(delta) >= LIMIAR_TROCA) irPara(indice + (delta < 0 ? 1 : -1))
    }
  }

  function aoCancelar() {
    arrasto.current = { x: null, id: null, moveu: false }
    setArrastando(false)
  }

  // Depois de arrastar, o "click" que o navegador dispara não deve abrir o destino.
  function aoClicarCaptura(event) {
    if (!arrasto.current.moveu) return
    arrasto.current.moveu = false
    event.stopPropagation()
    event.preventDefault()
  }

  function aoRolar(event) {
    // Só o gesto horizontal (touchpad / mouse inclinável) troca de destino; a rolagem vertical segue a página.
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

  function abrirGuia(nome) {
    setAuto(false)
    if (!buscando) onEscolher(nome)
  }

  if (carregando) {
    return (
      <section className="dc dc--carregando" aria-busy="true" aria-label="Carregando destinos">
        <header className="dc__topo">
          <h3 className="dc__titulo">Preparando sua próxima viagem…</h3>
        </header>
        <div className="dc__palco">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`dc__painel dc__painel--esqueleto${i === 0 ? ' is-aberto' : ''}`} />
          ))}
        </div>
      </section>
    )
  }

  if (total === 0) return null

  const posicao = Math.min(indice, total - 1)
  const atual = destinos[posicao]

  // Janela de painéis: o destino atual fica dentro dela, sem dar a volta (a trilha mostra a posição).
  const quantos = Math.min(total, estreita ? VISIVEIS_ESTREITO : VISIVEIS_LARGO)
  const inicio = Math.min(Math.max(posicao - Math.floor(quantos / 2), 0), total - quantos)
  const visiveis = destinos.slice(inicio, inicio + quantos)
  const trilhaTamanho = quantos / total
  const trilhaInicio = inicio / total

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
      onKeyDown={aoTeclar}
    >
      <header className="dc__topo">
        <div>
          <h3 className="dc__titulo">Para onde vamos?</h3>
          <p className="dc__sub">Escolha um destino para ver documentos, vistos e dicas da viagem.</p>
        </div>
        {total > 1 && (
          <div className="dc__ferramentas">
            <span className="dc__contador" aria-hidden="true">
              <span key={posicao} className="dc__contador-atual">
                {doisDigitos(posicao + 1)}
              </span>
              <span className="dc__contador-total"> / {doisDigitos(total)}</span>
            </span>
            <button type="button" className="dc__botao" onClick={() => irPara(indice - 1)} aria-label="Destino anterior">
              <Icone nome="esquerda" />
            </button>
            <button type="button" className="dc__botao" onClick={() => irPara(indice + 1)} aria-label="Próximo destino">
              <Icone nome="direita" />
            </button>
            <button
              type="button"
              className="dc__botao"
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
        className="dc__palco"
        data-arrastando={arrastando ? '' : undefined}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelar}
        onClickCapture={aoClicarCaptura}
        onWheel={aoRolar}
      >
        {visiveis.map((item, k) => {
          const i = inicio + k
          const aberto = i === posicao
          const foto = urlFotoDestino(item.fotoUrl)
          return (
            <div
              key={item.id}
              className={`dc__painel${aberto ? ' is-aberto' : ''}`}
              data-tom={tomDoDestino(item.destino)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${total}`}
            >
              <button
                type="button"
                className="dc__alvo"
                aria-current={aberto ? 'true' : undefined}
                aria-label={aberto ? `Abrir o guia de ${item.destino}` : `Ir para ${item.destino}`}
                onClick={() => (aberto ? abrirGuia(item.destino) : irPara(i))}
              >
                <span className="dc__inicial" aria-hidden="true">
                  {item.destino.charAt(0).toUpperCase()}
                </span>
                {foto && (
                  <img
                    className="dc__foto"
                    src={foto}
                    alt=""
                    draggable="false"
                    loading="eager"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                )}
                <span className="dc__sombra" aria-hidden="true" />

                <span className="dc__numero" aria-hidden="true">
                  {doisDigitos(i + 1)}
                </span>
                {/* Faixa fechada: só o nome, na vertical. */}
                <span className="dc__nome-vertical" aria-hidden="true">
                  {item.destino}
                </span>
                {/* Painel aberto: nome grande e o convite para abrir o guia. */}
                <span className="dc__conteudo">
                  <span className="dc__nome">{item.destino}</span>
                  <span className="dc__abrir">
                    {buscando ? (
                      'Abrindo o guia…'
                    ) : (
                      <>
                        Abrir guia do destino
                        <Icone nome="seta" />
                      </>
                    )}
                  </span>
                </span>
              </button>

              {/* Linha de progresso: é ela que dispara a troca automática, então pausa e retoma sem descompasso. */}
              {aberto && total > 1 && (
                <span className="dc__progresso" aria-hidden="true">
                  <span
                    key={`${posicao}-${auto}`}
                    className={`dc__progresso-fill${auto ? '' : ' is-desligado'}${tocando ? '' : ' is-parado'}`}
                    onAnimationEnd={() => irPara(indice + 1)}
                  />
                </span>
              )}
            </div>
          )
        })}
      </div>

      {/* Trilha: mostra que parte da lista está na tela. */}
      {total > quantos && (
        <div className="dc__trilha" aria-hidden="true">
          <span className="dc__trilha-janela" style={{ '--t': trilhaTamanho, '--i': trilhaInicio }} />
        </div>
      )}

      {/* Anuncia a troca de destino para leitores de tela. */}
      <p className="dc__sr" aria-live="polite">
        {`Destino ${posicao + 1} de ${total}: ${atual.destino}`}
      </p>
    </section>
  )
}

export default DestinosCarrossel