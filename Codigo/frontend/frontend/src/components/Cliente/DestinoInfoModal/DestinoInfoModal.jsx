import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useChecklistDestino } from '../../../hooks/useChecklistDestino'
import { urlFotoDestino } from '../../../services/conteudoDestinos'
import { tomDoDestino } from '../../../utils/destino'
import { formatDateTime } from '../../../utils/format'
import { contarConferidos, itensDeLista, separarBlocos } from '../../../utils/guiaDestino'
import CarimboGuia from './CarimboGuia'
import './DestinoInfoModal.css'

const ABAS = [
  { campo: 'requisitosDocumentais', titulo: 'Documentos', icone: 'documento' },
  { campo: 'vistos', titulo: 'Vistos', icone: 'visto' },
  { campo: 'dicas', titulo: 'Dicas', icone: 'dica' },
]

const SAIDA_MS = 200
const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
// Circunferência do anel de progresso (raio 19).
const VOLTA_ANEL = 2 * Math.PI * 19

function Icone({ nome }) {
  const caminhos = {
    fechar: 'M6 6l12 12M18 6L6 18',
    documento: 'M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5Zm7 0V8h4M9.5 12.5h5M9.5 16h5',
    visto: 'M12 3.5l7 2.6v5.6c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.1l7-2.6Zm-3 8.4l2.2 2.2L15.2 10',
    dica: 'M9.5 17.5h5M10 20.5h4M12 3.5a5.7 5.7 0 0 0-3.4 10.3c.6.5.9 1.1.9 1.7v.5h5v-.5c0-.6.3-1.2.9-1.7A5.7 5.7 0 0 0 12 3.5Z',
    seta: 'M5 12h14M13 6l6 6-6 6',
    ok: 'M5 12.5l4.5 4.5L19 7.5',
    relogio: 'M12 7v5l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z',
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d={caminhos[nome]} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Anel com o andamento do checklist de documentos (o texto ao lado é quem informa o número). */
function AnelPreparo({ feitos, total }) {
  const pronto = total > 0 && feitos === total
  return (
    <svg className={`dim__anel${pronto ? ' is-pronto' : ''}`} viewBox="0 0 46 46" width="46" height="46" aria-hidden="true" focusable="false">
      <circle className="dim__anel-trilho" cx="23" cy="23" r="19" />
      <circle
        className="dim__anel-fill"
        cx="23"
        cy="23"
        r="19"
        strokeDasharray={VOLTA_ANEL}
        strokeDashoffset={VOLTA_ANEL * (1 - (total ? feitos / total : 0))}
      />
      {pronto && <path className="dim__anel-ok" d="M15.5 23.5l5 5 10-11" />}
    </svg>
  )
}

/** Parágrafos e itens de lista viram cartões (um por item), na ordem em que o admin escreveu. */
function Cartoes({ blocos, icone, tipo }) {
  const cartoes = blocos.flatMap((bloco) => (bloco.tipo === 'lista' ? bloco.itens : [bloco.texto]))
  return (
    <ul className={`dim__cartoes dim__cartoes--${tipo}`} data-qtd={cartoes.length > 1 ? 'varios' : 'um'}>
      {cartoes.map((texto, i) => (
        <li key={`${i}-${texto}`} className="dim__cartao" style={{ '--i': i }}>
          <span className="dim__cartao-icone" aria-hidden="true">
            <Icone nome={icone} />
          </span>
          <span className="dim__cartao-texto">{texto}</span>
        </li>
      ))}
    </ul>
  )
}

/** Documentos: os itens da lista viram um checklist; os parágrafos continuam como observações. */
function ChecklistDocumentos({ blocos, conferidos, aoAlternar, aoLimpar }) {
  const itens = itensDeLista(blocos)
  const marcados = new Set(conferidos)
  let posicao = 0

  return (
    <>
      {itens.length > 0 && (
        <div className="dim__dica-topo">
          <span>Marque o que você já separou. As marcas ficam salvas neste aparelho.</span>
          {contarConferidos(itens, conferidos) > 0 && (
            <button type="button" className="dim__limpar" onClick={aoLimpar}>
              Limpar marcas
            </button>
          )}
        </div>
      )}
      {blocos.map((bloco, i) =>
        bloco.tipo === 'lista' ? (
          <ul key={i} className="dim__check">
            {bloco.itens.map((item) => {
              const marcado = marcados.has(item)
              const ordem = posicao++
              return (
                <li key={`${ordem}-${item}`} style={{ '--i': ordem }}>
                  <label className={`dim__item${marcado ? ' is-feito' : ''}`}>
                    <input type="checkbox" className="dim__item-input" checked={marcado} onChange={() => aoAlternar(item)} />
                    <span className="dim__item-caixa" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="16" height="16" focusable="false">
                        <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span className="dim__item-texto">{item}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        ) : (
          <p key={i} className="dim__nota">
            {bloco.texto}
          </p>
        ),
      )}
    </>
  )
}

/**
 * "Guia de viagem" do destino num modal em formato de passaporte: à esquerda a capa com a foto (ou
 * degradê), o carimbo de entrada e o andamento do checklist; à direita as abas Documentos / Vistos /
 * Dicas (só as que têm texto) e o convite para solicitar a reserva. No celular vira uma bottom sheet.
 *
 *  - Documentos: os itens da lista viram um checklist que o cliente marca (salvo só neste navegador);
 *  - Vistos e Dicas: cada item vira um cartão;
 *  - o texto cadastrado pelo admin é sempre texto (nunca HTML).
 *
 * `dados` é o conteúdo da API (null quando o destino não tem conteúdo cadastrado: aí mostra o aviso
 * `mensagemSemConteudo` e os caminhos para falar com a agência).
 *
 * Acessível: role="dialog", Esc fecha, o foco fica preso dentro e volta ao botão que abriu, a rolagem
 * da página fica travada enquanto o modal está aberto e o andamento do checklist é anunciado.
 */
function DestinoInfoModal({ destino, dados, mensagemSemConteudo, onFechar }) {
  const idTitulo = useId()
  const idPainel = useId()
  const caixa = useRef(null)
  const botaoFechar = useRef(null)
  const temporizador = useRef(null)
  const [saindo, setSaindo] = useState(false)

  const nome = dados?.destino ?? destino
  const foto = urlFotoDestino(dados?.fotoUrl)
  const checklist = useChecklistDestino(nome)

  const abas = dados ? ABAS.filter((aba) => dados[aba.campo]?.trim()) : []
  const [abaEscolhida, setAbaEscolhida] = useState(null)
  const abaAtiva = abas.find((aba) => aba.campo === abaEscolhida) ?? abas[0] ?? null
  const indiceAba = abaAtiva ? abas.indexOf(abaAtiva) : 0

  // Os textos são quebrados em blocos uma vez por conteúdo, não a cada marca no checklist.
  const blocos = useMemo(
    () => ({
      requisitosDocumentais: separarBlocos(dados?.requisitosDocumentais),
      vistos: separarBlocos(dados?.vistos),
      dicas: separarBlocos(dados?.dicas),
    }),
    [dados],
  )
  const itensDocumentos = useMemo(() => itensDeLista(blocos.requisitosDocumentais), [blocos])
  const feitos = contarConferidos(itensDocumentos, checklist.conferidos)
  const temChecklist = itensDocumentos.length > 0

  function fechar() {
    if (saindo) return
    setSaindo(true)
    temporizador.current = setTimeout(onFechar, SAIDA_MS)
  }

  useEffect(() => {
    const anterior = document.activeElement
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    botaoFechar.current?.focus()

    return () => {
      clearTimeout(temporizador.current)
      document.body.style.overflow = overflowAnterior
      if (anterior instanceof HTMLElement && document.contains(anterior)) anterior.focus()
    }
  }, [])

  function aoTeclar(event) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      fechar()
      return
    }
    if (event.key !== 'Tab') return

    // Mantém o Tab circulando só dentro do modal.
    const focaveis = [...caixa.current.querySelectorAll(FOCAVEIS)]
    if (focaveis.length === 0) return
    const primeiro = focaveis[0]
    const ultimo = focaveis[focaveis.length - 1]
    if (event.shiftKey && document.activeElement === primeiro) {
      event.preventDefault()
      ultimo.focus()
    } else if (!event.shiftKey && document.activeElement === ultimo) {
      event.preventDefault()
      primeiro.focus()
    }
  }

  function aoTeclarAbas(event) {
    const passo = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!passo) return
    event.preventDefault()
    const proxima = abas[(indiceAba + passo + abas.length) % abas.length]
    setAbaEscolhida(proxima.campo)
    document.getElementById(`${idPainel}-aba-${proxima.campo}`)?.focus()
  }

  function painel(aba) {
    if (aba.campo === 'requisitosDocumentais') {
      return <ChecklistDocumentos blocos={blocos.requisitosDocumentais} conferidos={checklist.conferidos} aoAlternar={checklist.alternar} aoLimpar={checklist.limpar} />
    }
    return <Cartoes blocos={blocos[aba.campo]} icone={aba.icone} tipo={aba.campo} />
  }

  return createPortal(
    <div
      className={`dim${saindo ? ' is-saindo' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) fechar()
      }}
    >
      <div ref={caixa} className={`dim__caixa${dados ? '' : ' dim__caixa--vazia'}`} role="dialog" aria-modal="true" aria-labelledby={idTitulo} onKeyDown={aoTeclar}>
        <header className="dim__capa" data-tom={tomDoDestino(nome)}>
          <span className="dim__inicial" aria-hidden="true">
            {nome.charAt(0).toUpperCase()}
          </span>
          {foto && (
            <img
              src={foto}
              alt=""
              draggable="false"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          )}

          <button ref={botaoFechar} type="button" className="dim__fechar" onClick={fechar} aria-label="Fechar">
            <Icone nome="fechar" />
          </button>

          <div className="dim__carimbo-area">
            <CarimboGuia nome={nome} />
          </div>

          <div className="dim__capa-txt">
            <h2 id={idTitulo} className="dim__titulo">
              {nome}
            </h2>
            {dados?.atualizadoEm && (
              <p className="dim__meta">
                <Icone nome="relogio" /> Atualizado em {formatDateTime(dados.atualizadoEm)}
              </p>
            )}

            {temChecklist && (
              <div className="dim__preparo" role="status">
                <AnelPreparo feitos={feitos} total={itensDocumentos.length} />
                <p className="dim__preparo-txt">
                  <strong>{feitos === itensDocumentos.length ? 'Documentação conferida' : `${feitos} de ${itensDocumentos.length} documentos`}</strong>
                  <span>{feitos === itensDocumentos.length ? 'Tudo certo para a viagem.' : 'conferidos no seu checklist'}</span>
                </p>
              </div>
            )}
          </div>
        </header>

        <div className="dim__conteudo">
          {!dados ? (
            <div className="dim__corpo dim__corpo--vazio">
              <p className="dim__aviso">{mensagemSemConteudo}</p>
              <p className="dim__links">
                <a href="/#contato">Falar com a agência</a>
                <Link to="/reserva">Solicitar uma reserva</Link>
              </p>
            </div>
          ) : (
            <>
              {abas.length > 1 && (
                <div className="dim__abas" role="tablist" aria-label="Informações do destino" style={{ '--n': abas.length, '--i': indiceAba }} onKeyDown={aoTeclarAbas}>
                  {abas.map((aba) => (
                    <button
                      key={aba.campo}
                      id={`${idPainel}-aba-${aba.campo}`}
                      type="button"
                      role="tab"
                      aria-selected={aba === abaAtiva}
                      aria-controls={idPainel}
                      tabIndex={aba === abaAtiva ? 0 : -1}
                      className={`dim__aba${aba === abaAtiva ? ' is-ativa' : ''}`}
                      onClick={() => setAbaEscolhida(aba.campo)}
                    >
                      <Icone nome={aba.icone} />
                      {aba.titulo}
                    </button>
                  ))}
                </div>
              )}

              <div className="dim__corpo">
                {abaAtiva ? (
                  <div key={abaAtiva.campo} id={idPainel} className="dim__painel" role="tabpanel" aria-labelledby={`${idPainel}-aba-${abaAtiva.campo}`}>
                    {abas.length === 1 && <h3 className="dim__sec">{abaAtiva.titulo}</h3>}
                    {painel(abaAtiva)}
                  </div>
                ) : (
                  <p className="dim__nota">Este destino ainda não tem detalhes cadastrados.</p>
                )}
              </div>

              <footer className="dim__rodape">
                <p className="dim__convite">Gostou do destino?</p>
                <Link to="/reserva" className="dim__reservar">
                  Solicitar reserva <Icone nome="seta" />
                </Link>
              </footer>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default DestinoInfoModal
