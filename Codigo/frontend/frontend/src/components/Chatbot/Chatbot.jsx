import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { enviarMensagemChatbot } from '../../services/chatbot'
import { aoMudarSessao, getClienteId } from '../../services/sessao'
import './Chatbot.css'

// O chatbot é do site público e da área do cliente: não aparece no painel admin nem nas telas de entrada.
const ROTAS_SEM_CHATBOT = /^\/(admin(\/|$)|login\/?$|cadastro\/?$)/
const MAX_MENSAGEM = 300
const MAX_HISTORICO = 100 // o histórico guarda só as últimas mensagens
const MSG_ERRO = 'Não foi possível falar com o assistente agora.'

/**
 * Assistente virtual da C3T Viagens: botão flutuante que abre um painel de conversa (UC15 e UC04).
 *
 * O servidor não guarda a conversa. Este componente guarda o "contexto" devolvido pelo backend e o
 * envia de volta a cada mensagem. As respostas são texto puro e aparecem como texto (com quebras de
 * linha), nunca como HTML. Os botões rápidos enviam o próprio rótulo como mensagem.
 *
 * Fica montado uma vez em App.jsx, dentro do BrowserRouter: o histórico sobrevive à troca de página.
 */
function Chatbot() {
  const { pathname } = useLocation()

  const [aberto, setAberto] = useState(false)
  const [iniciado, setIniciado] = useState(false)
  const [mensagens, setMensagens] = useState([])
  const [opcoes, setOpcoes] = useState([])
  const [contexto, setContexto] = useState({})
  const [acao, setAcao] = useState('NENHUMA')
  const [texto, setTexto] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null) // { texto, mensagem } — "mensagem" é o que tentar de novo

  const proximoId = useRef(0)
  const geracao = useRef(0) // muda quando a sessão muda, para descartar respostas atrasadas
  const focarAoTerminar = useRef(false)
  const painelRef = useRef(null)
  const ocupado = useRef(false) // trava síncrona contra clique duplo
  const botaoRef = useRef(null)
  const campoRef = useRef(null)
  const listaRef = useRef(null)

  // Leva a rolagem para o fim quando chega mensagem nova.
  useEffect(() => {
    if (listaRef.current) listaRef.current.scrollTop = listaRef.current.scrollHeight
  }, [mensagens, carregando, erro, opcoes])

  // Login ou logout (nesta ou em outra aba) apaga a conversa: o histórico e o contexto (que pode ter
  // origem, destino e contato) não podem passar para a próxima pessoa que usar este navegador.
  useEffect(() => {
    let ultimo = getClienteId()
    return aoMudarSessao(() => {
      const atual = getClienteId()
      if (atual === ultimo) return
      ultimo = atual
      geracao.current += 1
      setAberto(false)
      setIniciado(false)
      setMensagens([])
      setOpcoes([])
      setContexto({})
      setAcao('NENHUMA')
      setErro(null)
      setTexto('')
    })
  }, [])

  // O foco vai para o campo ao abrir e volta para ele quando a resposta chega (o campo fica desabilitado
  // enquanto o servidor responde, e um campo desabilitado perde o foco). Não rouba o foco se a pessoa já
  // foi para outro lugar da página: o painel não é modal.
  useEffect(() => {
    if (!aberto || carregando) return
    const foco = document.activeElement
    if (focarAoTerminar.current || foco === document.body || painelRef.current?.contains(foco)) {
      campoRef.current?.focus()
      focarAoTerminar.current = false
    }
  }, [aberto, carregando])

  function adicionar(autor, textos) {
    const novas = textos.map((t) => ({ id: proximoId.current++, autor, texto: t }))
    setMensagens((atual) => [...atual, ...novas].slice(-MAX_HISTORICO))
  }

  async function enviar(mensagem, { exibir = true } = {}) {
    if (ocupado.current) return
    ocupado.current = true
    const minhaGeracao = geracao.current
    setErro(null)
    setAcao('NENHUMA')
    setOpcoes([])
    if (exibir) adicionar('usuario', [mensagem])
    setCarregando(true)

    try {
      const resposta = await enviarMensagemChatbot({ mensagem, contexto, clienteId: getClienteId() })
      if (minhaGeracao !== geracao.current) return // a sessão mudou enquanto esperava
      adicionar('bot', resposta.respostas ?? [])
      setOpcoes(resposta.opcoes ?? [])
      setContexto(resposta.contexto ?? {})
      setAcao(resposta.acao ?? 'NENHUMA')
    } catch (falha) {
      if (minhaGeracao !== geracao.current) return
      // 400 = mensagem inválida ou contexto inválido: recomeça a conversa e mostra o motivo.
      if (falha.status === 400) setContexto({})
      setErro({ texto: falha.status === 400 ? falha.message : MSG_ERRO, mensagem })
    } finally {
      ocupado.current = false
      setCarregando(false)
    }
  }

  function alternar() {
    if (aberto) {
      setAberto(false)
      return
    }
    setAberto(true)
    focarAoTerminar.current = true
    if (!iniciado) {
      setIniciado(true)
      // A saudação e o menu vêm do servidor, para os botões ficarem sempre em sincronia com ele.
      enviar('Menu', { exibir: false })
    }
  }

  function fechar() {
    setAberto(false)
    botaoRef.current?.focus()
  }

  function aoSubmeter(event) {
    event.preventDefault()
    const mensagem = texto.trim()
    if (!mensagem || carregando) return
    setTexto('')
    enviar(mensagem)
  }

  function aoTeclar(event) {
    if (event.key === 'Escape') fechar()
  }

  if (ROTAS_SEM_CHATBOT.test(pathname)) return null

  return (
    <div className="chatbot">
      {aberto && (
        <section
          id="chatbot-painel"
          className="chatbot__painel"
          role="dialog"
          ref={painelRef}
          aria-label="Assistente virtual da C3T Viagens"
          onKeyDown={aoTeclar}
        >
          <header className="chatbot__topo">
            <div>
              <strong>Assistente C3T</strong>
              <span>Destinos e pedidos de cotação</span>
            </div>
            <button type="button" className="chatbot__fechar" onClick={fechar} aria-label="Fechar o assistente">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div className="chatbot__lista" ref={listaRef} role="log" aria-live="polite" aria-busy={carregando}>
            {mensagens.map((m) => (
              <div key={m.id} className={`chatbot__msg chatbot__msg--${m.autor}`}>
                <p>{m.texto}</p>
              </div>
            ))}

            {carregando && (
              <div className="chatbot__msg chatbot__msg--bot chatbot__digitando" role="status" aria-label="O assistente está digitando">
                <span />
                <span />
                <span />
              </div>
            )}

            {acao === 'ENCAMINHAR_ATENDENTE' && !carregando && (
              <p className="chatbot__link">
                {/* Nova aba: abrir na mesma recarregaria a página e apagaria a conversa. */}
                <a href="/#contato" target="_blank" rel="noopener noreferrer">
                  Ir para o contato da agência
                </a>
              </p>
            )}

            {erro && (
              <div className="chatbot__erro" role="alert">
                <p>{erro.texto}</p>
                <button type="button" onClick={() => enviar(erro.mensagem, { exibir: false })}>
                  Tentar novamente
                </button>
              </div>
            )}

            {opcoes.length > 0 && !carregando && (
              <div className="chatbot__opcoes" role="group" aria-label="Respostas rápidas">
                {opcoes.map((opcao) => (
                  <button key={opcao} type="button" onClick={() => enviar(opcao)}>
                    {opcao}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="chatbot__form" onSubmit={aoSubmeter}>
            <input
              ref={campoRef}
              type="text"
              value={texto}
              onChange={(event) => setTexto(event.target.value)}
              maxLength={MAX_MENSAGEM}
              placeholder="Digite sua mensagem"
              aria-label="Digite sua mensagem"
              autoComplete="off"
              disabled={carregando}
            />
            <button type="submit" disabled={carregando || !texto.trim()}>
              Enviar
            </button>
          </form>
        </section>
      )}

      <button
        ref={botaoRef}
        type="button"
        className="chatbot__botao"
        onClick={alternar}
        aria-expanded={aberto}
        aria-controls={aberto ? 'chatbot-painel' : undefined}
        aria-label={aberto ? 'Fechar o assistente virtual' : 'Abrir o assistente virtual'}
      >
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path
            d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.4c-.4.3-1-.0-1-.5V16A2.5 2.5 0 0 1 4 13.5v-7Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="10" r="1" fill="currentColor" />
          <circle cx="12" cy="10" r="1" fill="currentColor" />
          <circle cx="15" cy="10" r="1" fill="currentColor" />
        </svg>
      </button>
    </div>
  )
}

export default Chatbot
