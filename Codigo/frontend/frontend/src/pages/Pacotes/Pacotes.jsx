import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { listarDestinosComConteudo, urlFotoDestino } from '../../services/conteudoDestinos'
import { listarPacotesDisponiveis } from '../../services/pacotes'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { formatCurrencyCents } from '../../utils/format'
import { MODAL_LABEL } from '../../utils/viagem'
import { descreverJanela, itensDaLista } from '../../utils/pacote'
import SolicitarPacote from './SolicitarPacote'
import './Pacotes.css'

/** Foto de capa do pacote: a do destino, quando o admin cadastrou uma em Destinos (compara sem diferenciar maiúsculas). */
/** Tempo que cada pacote fica em destaque na rotação automática. */
const DURACAO_SLIDE_MS = 6000

function prefereMovimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function fotoDoPacote(pacote, fotosPorDestino) {
  return fotosPorDestino.get(pacote.destino.trim().toLowerCase()) ?? null
}

/**
 * Área do cliente: pacotes de viagem prontos, cadastrados pelo admin. O cliente escolhe a data de
 * ida e o número de passageiros e envia o pedido; a solicitação aparece em "Minhas solicitações"
 * como as demais e a equipe segue o fluxo normal (análise, confirmação e voucher).
 *
 * Os textos dos pacotes são texto puro: aparecem como texto (a lista de itens por linha), nunca HTML.
 * A foto é a do destino (Destinos); sem foto, o cartão usa um fundo em degradê.
 *
 * Os pacotes aparecem em um carrossel animado: o cartão central fica em destaque, a rotação
 * automática (com barra de progresso) pausa ao passar o mouse, ao focar ou ao tocar, e o cliente
 * pode navegar por setas, pontos, teclado (← →), arraste/rolagem ou pausar a rotação. Quem
 * prefere menos movimento (prefers-reduced-motion) começa com a rotação automática desligada.
 */
function Pacotes() {
  const clienteId = getClienteId()

  const [pacotes, setPacotes] = useState([])
  const [fotos, setFotos] = useState(() => new Map())
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)

  // Carrossel: cartão em destaque, rotação automática e pausas temporárias (mouse, foco, toque).
  const [ativo, setAtivo] = useState(0)
  const [rodando, setRodando] = useState(() => !prefereMovimentoReduzido())
  const [interagindo, setInteragindo] = useState(false)
  const trilhaRef = useRef(null)
  const quadroRef = useRef(0)
  const programatico = useRef(false)
  const temporizadores = useRef({ programatico: null, toque: null })

  const [escolhido, setEscolhido] = useState(null)
  const [sucesso, setSucesso] = useState(null)
  // Aviso de um pedido recusado porque o pacote saiu do ar; separado de `erro` (que a recarga da lista limpa).
  const [erroPedido, setErroPedido] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregar() {
      setCarregando(true)
      try {
        const lista = await listarPacotesDisponiveis()
        if (!ativo) return
        setPacotes(lista ?? [])
        setErro('')
      } catch (erroCarregar) {
        if (ativo) setErro(erroCarregar.message)
      } finally {
        if (ativo) setCarregando(false)
      }

      // As fotos são enfeite: se falharem, os cartões usam o degradê.
      try {
        const destinos = await listarDestinosComConteudo()
        if (!ativo) return
        setFotos(
          new Map(
            (destinos ?? [])
              .filter((item) => item.fotoUrl)
              .map((item) => [item.destino.trim().toLowerCase(), urlFotoDestino(item.fotoUrl)]),
          ),
        )
      } catch {
        // sem fotos
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [recarga])

  useEffect(() => {
    const timers = temporizadores.current
    return () => {
      cancelAnimationFrame(quadroRef.current)
      clearTimeout(timers.programatico)
      clearTimeout(timers.toque)
    }
  }, [])

  /** Leva o cartão `indice` (com volta ao início/fim) para o centro da trilha. */
  const irPara = useCallback((indice) => {
    const trilha = trilhaRef.current
    if (!trilha || trilha.children.length === 0) return
    const alvo = (indice + trilha.children.length) % trilha.children.length
    const card = trilha.children[alvo]

    // Enquanto a rolagem suave acontece, ignora o cálculo por posição para o destaque não piscar nos cartões do meio.
    programatico.current = true
    clearTimeout(temporizadores.current.programatico)
    temporizadores.current.programatico = setTimeout(() => {
      programatico.current = false
    }, 800)

    trilha.scrollTo({
      left: card.offsetLeft - (trilha.clientWidth - card.offsetWidth) / 2,
      behavior: prefereMovimentoReduzido() ? 'auto' : 'smooth',
    })
    setAtivo(alvo)
  }, [])

  /** Rolagem feita pelo cliente (arraste, trackpad, toque): destaca o cartão mais próximo do centro. */
  function aoRolar() {
    if (programatico.current) return
    cancelAnimationFrame(quadroRef.current)
    quadroRef.current = requestAnimationFrame(() => {
      const trilha = trilhaRef.current
      if (!trilha) return
      const centro = trilha.scrollLeft + trilha.clientWidth / 2
      let melhor = 0
      let menor = Infinity
      Array.from(trilha.children).forEach((card, i) => {
        const distancia = Math.abs(card.offsetLeft + card.offsetWidth / 2 - centro)
        if (distancia < menor) {
          menor = distancia
          melhor = i
        }
      })
      setAtivo(melhor)
    })
  }

  function aoTeclar(event) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      irPara(atual + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      irPara(atual - 1)
    }
  }

  function aoTocar() {
    clearTimeout(temporizadores.current.toque)
    setInteragindo(true)
  }

  function aoSoltarToque() {
    clearTimeout(temporizadores.current.toque)
    temporizadores.current.toque = setTimeout(() => setInteragindo(false), 3000)
  }

  function abrir(pacote) {
    setEscolhido(pacote)
  }

  function fechar() {
    setEscolhido(null)
  }

  function aoEnviar(criada) {
    setErroPedido('')
    setSucesso({ id: criada.id, pacote: escolhido.nome })
    setEscolhido(null)
  }

  function aoFicarIndisponivel(mensagem) {
    setEscolhido(null)
    setErroPedido(mensagem)
    setRecarga((n) => n + 1)
  }

  const total = pacotes.length
  const atual = Math.min(ativo, Math.max(0, total - 1))

  return (
    <ClienteLayout
      nome={getClienteNome()}
      activeKey="pacotes"
      eyebrow="Pacotes de viagem"
      title="Pacotes prontos"
      subtitle="Escolha um roteiro pronto, informe a data de ida e quantos viajam. Nossa equipe confirma os detalhes com você."
    >
      {sucesso && (
        <SuccessModal
          title="Solicitação enviada"
          message={
            <>
              Solicitação <strong>#{sucesso.id}</strong> do pacote “{sucesso.pacote}” enviada! Nossa equipe vai analisá-la.
              Acompanhe a situação em <Link to="/area">Minhas solicitações</Link>.
            </>
          }
          onClose={() => setSucesso(null)}
        />
      )}
      {erroPedido && (
        <p className="pacotes__error" role="alert">
          {erroPedido} A lista foi atualizada.
        </p>
      )}
      {erro && (
        <p className="pacotes__error" role="alert">
          Não foi possível carregar os pacotes: {erro}
        </p>
      )}

      {carregando ? (
        <div className="pacotes__carregando" role="status" aria-live="polite">
          <span className="pacotes__sr">Carregando pacotes...</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="pacotes__esqueleto" aria-hidden="true" style={{ '--i': i }}>
              <span className="pacotes__esqueleto-capa" />
              <span style={{ width: '40%' }} />
              <span style={{ width: '75%' }} />
              <span style={{ width: '60%' }} />
            </div>
          ))}
        </div>
      ) : pacotes.length === 0 ? (
        <div className="pacotes__vazio">
          <p>No momento não temos pacotes disponíveis.</p>
          <p>
            Prefere um roteiro sob medida? <Link to="/reserva">Solicite uma cotação</Link>.
          </p>
        </div>
      ) : (
        <section
          className={`pacotes__carrossel${interagindo ? ' is-pausado' : ''}`}
          aria-roledescription="carrossel"
          aria-label="Pacotes de viagem"
          onKeyDown={aoTeclar}
          onMouseEnter={() => setInteragindo(true)}
          onMouseLeave={() => setInteragindo(false)}
          onFocus={() => setInteragindo(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setInteragindo(false)
          }}
          onTouchStart={aoTocar}
          onTouchEnd={aoSoltarToque}
        >
          <ul className="pacotes__grade" ref={trilhaRef} onScroll={aoRolar}>
            {pacotes.map((pacote, indice) => {
              const foto = fotoDoPacote(pacote, fotos)
              const itens = itensDaLista(pacote.itensIncluidos)
              const janela = descreverJanela(pacote)
              const emDestaque = indice === atual
              return (
                <li
                  key={pacote.id}
                  className={`pacotes__card${emDestaque ? ' is-ativo' : ''}`}
                  style={{ '--i': indice }}
                  aria-label={`Pacote ${indice + 1} de ${total}`}
                  // Cartão fora de destaque: o primeiro clique/foco só o traz para o centro (evita abrir o modal sem querer).
                  onClickCapture={(event) => {
                    if (emDestaque) return
                    event.preventDefault()
                    event.stopPropagation()
                    irPara(indice)
                  }}
                  onFocus={() => {
                    if (!emDestaque) irPara(indice)
                  }}
                >
                  <div className="pacotes__capa">
                    {foto ? (
                      <img src={foto} alt={`Foto de ${pacote.destino}`} loading="lazy" draggable="false" />
                    ) : (
                      <span className="pacotes__capa-inicial" aria-hidden="true">
                        {pacote.destino.trim().charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="pacotes__selo">
                      {pacote.duracaoNoites} {pacote.duracaoNoites === 1 ? 'noite' : 'noites'}
                    </span>
                  </div>

                  <div className="pacotes__corpo">
                    <span className="pacotes__destino">{pacote.destino}</span>
                    <h2 className="pacotes__nome">{pacote.nome}</h2>
                    {pacote.descricao && <p className="pacotes__descricao">{pacote.descricao}</p>}

                    <p className="pacotes__meta">
                      {MODAL_LABEL[pacote.modalTransporte] ?? pacote.modalTransporte}
                      {pacote.companhia ? ` · ${pacote.companhia}` : ''}
                    </p>

                    {itens.length > 0 && (
                      <ul className="pacotes__itens">
                        {itens.map((item, posicao) => (
                          <li key={`${posicao}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    )}

                    {janela && <p className="pacotes__janela">{janela}</p>}

                    <div className="pacotes__rodape">
                      <div className="pacotes__preco">
                        <span>por pessoa</span>
                        <strong>{formatCurrencyCents(pacote.valorPorPessoa)}</strong>
                      </div>
                      <button type="button" className="btn btn--primary cliente__btn" onClick={() => abrir(pacote)}>
                        Solicitar pacote
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {total > 1 && (
            <div className="pacotes__controles">
              <button type="button" className="pacotes__seta" onClick={() => irPara(atual - 1)} aria-label="Pacote anterior">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>

              <div className="pacotes__pontos">
                {pacotes.map((pacote, indice) => (
                  <button
                    key={pacote.id}
                    type="button"
                    className={`pacotes__ponto${indice === atual ? ' is-ativo' : ''}`}
                    onClick={() => irPara(indice)}
                    aria-label={`Ir para ${pacote.nome}`}
                    aria-current={indice === atual ? 'true' : undefined}
                  >
                    {/* Barra de progresso da rotação automática: ao terminar, avança para o próximo pacote. */}
                    {indice === atual && rodando && (
                      <i
                        key={atual}
                        className="pacotes__progresso"
                        style={{ animationDuration: `${DURACAO_SLIDE_MS}ms` }}
                        onAnimationEnd={() => irPara(atual + 1)}
                      />
                    )}
                  </button>
                ))}
              </div>

              <button type="button" className="pacotes__seta" onClick={() => irPara(atual + 1)} aria-label="Próximo pacote">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <span className="pacotes__contador" aria-live={rodando ? 'off' : 'polite'}>
                {atual + 1} / {total}
              </span>

              <button
                type="button"
                className="pacotes__pausa"
                onClick={() => setRodando((valor) => !valor)}
                aria-pressed={!rodando}
                aria-label={rodando ? 'Pausar a rotação automática' : 'Retomar a rotação automática'}
                title={rodando ? 'Pausar a rotação automática' : 'Retomar a rotação automática'}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                  {rodando ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5l11 7-11 7z" />}
                </svg>
              </button>
            </div>
          )}
        </section>
      )}

      {escolhido && (
        <SolicitarPacote
          key={escolhido.id}
          pacote={escolhido}
          clienteId={clienteId}
          onFechar={fechar}
          onEnviado={aoEnviar}
          onIndisponivel={aoFicarIndisponivel}
        />
      )}
    </ClienteLayout>
  )
}

export default Pacotes