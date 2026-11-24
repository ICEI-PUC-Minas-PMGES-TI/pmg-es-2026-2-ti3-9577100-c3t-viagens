import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { urlFotoDestino } from '../../../services/conteudoDestinos'
import { tomDoDestino } from '../../../utils/destino'
import { formatDateTime } from '../../../utils/format'
import './DestinoInfoModal.css'

const ABAS = [
  { campo: 'requisitosDocumentais', titulo: 'Documentos', icone: 'documento' },
  { campo: 'vistos', titulo: 'Vistos', icone: 'visto' },
  { campo: 'dicas', titulo: 'Dicas', icone: 'dica' },
]

const SAIDA_MS = 200
const FOCAVEIS = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function Icone({ nome }) {
  const caminhos = {
    fechar: 'M6 6l12 12M18 6L6 18',
    documento: 'M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5Zm7 0V8h4M9.5 12.5h5M9.5 16h5',
    visto: 'M12 3.5l7 2.6v5.6c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.1l7-2.6Zm-3 8.4l2.2 2.2L15.2 10',
    dica: 'M9.5 17.5h5M10 20.5h4M12 3.5a5.7 5.7 0 0 0-3.4 10.3c.6.5.9 1.1.9 1.7v.5h5v-.5c0-.6.3-1.2.9-1.7A5.7 5.7 0 0 0 12 3.5Z',
    seta: 'M5 12h14M13 6l6 6-6 6',
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={caminhos[nome]} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Texto cadastrado pelo admin, sempre como texto (nunca HTML). Linhas que começam com "-", "•" ou "*"
 * viram uma lista com marcador; as demais linhas viram parágrafos.
 */
function Texto({ texto }) {
  const blocos = []
  texto
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter(Boolean)
    .forEach((linha) => {
      const item = linha.match(/^[-•*–]\s+(.*)$/)
      const ultimo = blocos[blocos.length - 1]
      if (item && ultimo?.tipo === 'lista') ultimo.itens.push(item[1])
      else if (item) blocos.push({ tipo: 'lista', itens: [item[1]] })
      else blocos.push({ tipo: 'paragrafo', texto: linha })
    })

  return blocos.map((bloco, i) =>
    bloco.tipo === 'lista' ? (
      <ul key={i} className="dim__lista">
        {bloco.itens.map((item, j) => (
          <li key={j}>{item}</li>
        ))}
      </ul>
    ) : (
      <p key={i} className="dim__paragrafo">
        {bloco.texto}
      </p>
    ),
  )
}

/**
 * "Guia de viagem" do destino num modal discreto: capa com a foto (ou degradê), abas
 * Documentos / Vistos / Dicas (só as que têm texto) e rodapé com a data de atualização.
 * No celular vira uma bottom sheet que sobe da base da tela.
 *
 * `dados` é o conteúdo da API (null quando o destino não tem conteúdo cadastrado: aí mostra o aviso
 * `mensagemSemConteudo` e os caminhos para falar com a agência).
 *
 * Acessível: role="dialog", Esc fecha, o foco fica preso dentro e volta ao botão que abriu, e a
 * rolagem da página fica travada enquanto o modal está aberto.
 */
function DestinoInfoModal({ destino, dados, mensagemSemConteudo, onFechar }) {
  const idTitulo = useId()
  const idPainel = useId()
  const caixa = useRef(null)
  const botaoFechar = useRef(null)
  const temporizador = useRef(null)
  const [saindo, setSaindo] = useState(false)

  const abas = dados ? ABAS.filter((aba) => dados[aba.campo]?.trim()) : []
  const [abaEscolhida, setAbaEscolhida] = useState(null)
  const abaAtiva = abas.find((aba) => aba.campo === abaEscolhida) ?? abas[0] ?? null
  const indiceAba = abaAtiva ? abas.indexOf(abaAtiva) : 0

  const nome = dados?.destino ?? destino
  const foto = urlFotoDestino(dados?.fotoUrl)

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

  return createPortal(
    <div
      className={`dim${saindo ? ' is-saindo' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) fechar()
      }}
    >
      <div ref={caixa} className="dim__caixa" role="dialog" aria-modal="true" aria-labelledby={idTitulo} onKeyDown={aoTeclar}>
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
          <div className="dim__capa-txt">
            <span className="dim__chip">Guia de viagem</span>
            <h2 id={idTitulo} className="dim__titulo">
              {nome}
            </h2>
          </div>
        </header>

        {!dados ? (
          <div className="dim__corpo">
            <p className="dim__paragrafo">{mensagemSemConteudo}</p>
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
                  <Texto texto={dados[abaAtiva.campo]} />
                </div>
              ) : (
                <p className="dim__paragrafo">Este destino ainda não tem detalhes cadastrados.</p>
              )}
            </div>

            <footer className="dim__rodape">
              <span className="dim__atualizado">{dados.atualizadoEm ? `Atualizado em ${formatDateTime(dados.atualizadoEm)}` : ''}</span>
              <Link to="/reserva" className="dim__reservar">
                Solicitar reserva <Icone nome="seta" />
              </Link>
            </footer>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default DestinoInfoModal