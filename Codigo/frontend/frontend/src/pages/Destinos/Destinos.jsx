import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import DestinosCarrossel from '../../components/Cliente/DestinosCarrossel/DestinosCarrossel'
import DestinoInfoModal from '../../components/Cliente/DestinoInfoModal/DestinoInfoModal'
import { buscarConteudoDestino, listarDestinosComConteudo } from '../../services/conteudoDestinos'
import { getClienteNome } from '../../services/sessao'
import './Destinos.css'

// Mesmo texto do backend (ConteudoDestinoService) para destino sem conteúdo cadastrado.
const MSG_SEM_CONTEUDO =
  'Ainda não temos informações cadastradas para este destino. Entre em contato com a C3T Viagens para orientações.'
const MSG_ERRO = 'Não foi possível carregar as informações agora.'

const CHAVE_RECENTES = 'c3t:destinos-recentes'
const MAX_RECENTES = 5
const MAX_SUGESTOES = 6

function Icone({ nome }) {
  const caminhos = {
    busca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4',
    limpar: 'M6 6l12 12M18 6 6 18',
    dado: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
    relogio: 'M12 7v5l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z',
    pin: 'M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Zm0-8.3a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z',
    aviso: 'M12 8v5M12 16.5h.01M10.3 4.2 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z',
    info: 'M12 11v5M12 7.5h.01M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z',
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d={caminhos[nome]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Últimas consultas bem-sucedidas, guardadas só neste navegador (falha silenciosa se o armazenamento estiver bloqueado). */
function lerRecentes() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_RECENTES) ?? '[]')
    return Array.isArray(lista) ? lista.filter((nome) => typeof nome === 'string').slice(0, MAX_RECENTES) : []
  } catch {
    return []
  }
}

function gravarRecentes(lista) {
  try {
    localStorage.setItem(CHAVE_RECENTES, JSON.stringify(lista))
  } catch {
    // Sem armazenamento disponível: o histórico simplesmente não persiste.
  }
}

function primeiroNome(nome) {
  return (nome ?? '').trim().split(/\s+/)[0] || ''
}

/**
 * Página pública de consulta do conteúdo informativo de destinos (UC15): o cliente (ou visitante)
 * escolhe o destino e vê requisitos documentais, vistos e dicas cadastrados pela agência.
 *
 * São três situações diferentes, e a tela não as mistura:
 *  - destino com conteúdo: abre o "guia de viagem" num modal, só com as abas preenchidas;
 *  - destino sem conteúdo (backend responde 404): o modal mostra o aviso e sugere falar com a agência;
 *  - falha ao carregar (rede, 500 etc.): mensagem genérica com "Tentar novamente".
 * O conteúdo é texto puro: aparece como texto (com quebras de linha), nunca como HTML.
 *
 * A busca ganhou atalhos para chegar mais rápido ao guia: sugestões (os primeiros destinos da lista),
 * consultas recentes (neste navegador), "Me surpreenda" (destino sorteado) e a tecla "/" para focar o campo.
 *
 * Os destinos ficam num carrossel compacto (components/Cliente/DestinosCarrossel); as informações do
 * destino ficam no modal (components/Cliente/DestinoInfoModal), para a tela continuar leve.
 *
 * Link direto: /destinos?destino=Lisboa já abre a consulta desse destino (usado pela vitrine da home).
 */

function Destinos() {
  const [searchParams] = useSearchParams()
  const destinoDaUrl = searchParams.get('destino')

  const [destinos, setDestinos] = useState([])
  const [erroLista, setErroLista] = useState(false)
  const [carregandoLista, setCarregandoLista] = useState(true)
  const [recargaLista, setRecargaLista] = useState(0)

  const [busca, setBusca] = useState('')
  const [buscando, setBuscando] = useState(false)
  // null | { tipo: 'conteudo', dados } | { tipo: 'sem-conteudo' } | { tipo: 'erro' } | { tipo: 'vazio' }
  const [resultado, setResultado] = useState(null)
  const [ultimaBusca, setUltimaBusca] = useState('')
  // O guia do destino (conteúdo ou aviso de "sem conteúdo") abre num modal.
  const [modalAberto, setModalAberto] = useState(false)
  const [recentes, setRecentes] = useState(lerRecentes)

  // Descarta respostas antigas quando o usuário faz uma nova busca antes da anterior terminar.
  const buscaAtual = useRef(0)
  const campoBusca = useRef(null)

  useEffect(() => {
    let ativo = true

    async function carregar() {
      setCarregandoLista(true)
      try {
        const lista = await listarDestinosComConteudo()
        if (ativo) {
          setDestinos(lista ?? [])
          setErroLista(false)
        }
      } catch {
        if (ativo) setErroLista(true)
      } finally {
        if (ativo) setCarregandoLista(false)
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [recargaLista])

  // Atalho "/" foca o campo de busca (como em tantos sites), sem atrapalhar quem está digitando.
  useEffect(() => {
    function aoTeclar(event) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      const alvo = event.target
      const digitando = alvo instanceof HTMLElement && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName))
      if (digitando) return
      event.preventDefault()
      campoBusca.current?.focus()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  function lembrar(nome) {
    setRecentes((atuais) => {
      const proximos = [nome, ...atuais.filter((item) => item.toLowerCase() !== nome.toLowerCase())].slice(0, MAX_RECENTES)
      gravarRecentes(proximos)
      return proximos
    })
  }

  async function consultar(destino) {
    const nome = destino.trim()
    if (!nome) {
      // Invalida uma busca em andamento, para ela nao sobrescrever este aviso depois.
      buscaAtual.current += 1
      setBuscando(false)
      setModalAberto(false)
      setResultado({ tipo: 'vazio' })
      return
    }

    const numero = ++buscaAtual.current
    setBuscando(true)
    setUltimaBusca(nome)
    try {
      const dados = await buscarConteudoDestino(nome)
      if (numero === buscaAtual.current) {
        setResultado({ tipo: 'conteudo', dados })
        setModalAberto(true)
        lembrar(dados.destino ?? nome)
      }
    } catch (erro) {
      if (numero !== buscaAtual.current) return
      const semConteudo = erro.status === 404
      setResultado({ tipo: semConteudo ? 'sem-conteudo' : 'erro' })
      setModalAberto(semConteudo)
    } finally {
      if (numero === buscaAtual.current) setBuscando(false)
    }
  }

  // Vindo de um link com ?destino=, consulta o destino sozinho e abre o guia.
  useEffect(() => {
    if (!destinoDaUrl) return
    setBusca(destinoDaUrl)
    consultar(destinoDaUrl)
  }, [destinoDaUrl])

  function enviar(event) {
    event.preventDefault()
    consultar(busca)
  }

  function escolher(destino) {
    setBusca(destino)
    consultar(destino)
  }

  function surpreender() {
    if (destinos.length === 0 || buscando) return
    // Sorteia entre os destinos que não são o último consultado, para o botão sempre "mudar" de lugar.
    const candidatos = destinos.length > 1 ? destinos.filter((item) => item.destino.toLowerCase() !== ultimaBusca.toLowerCase()) : destinos
    const sorteado = candidatos[Math.floor(Math.random() * candidatos.length)]
    escolher(sorteado.destino)
  }

  function limpar() {
    setBusca('')
    if (resultado?.tipo === 'vazio') setResultado(null)
    campoBusca.current?.focus()
  }

  function fecharModal() {
    setModalAberto(false)
    setResultado(null)
  }

  const destinoAtivo = resultado?.tipo === 'conteudo' ? resultado.dados.destino.toLowerCase() : null
  const modalVisivel = modalAberto && (resultado?.tipo === 'conteudo' || resultado?.tipo === 'sem-conteudo')
  const campoVazio = resultado?.tipo === 'vazio'

  const sugestoes = useMemo(() => destinos.slice(0, MAX_SUGESTOES).map((item) => item.destino), [destinos])
  const nomeCliente = primeiroNome(getClienteNome())

  return (
    <ClienteLayout
      nome={getClienteNome()}
      activeKey="destinos"
      eyebrow="Informações de viagem"
      title="Destinos"
      subtitle="Consulte os documentos exigidos, os vistos e as dicas dos destinos que a agência já cadastrou."
    >
      <section className="destinos__busca" aria-labelledby="destinos-busca-titulo">
        <span className="destinos__busca-brilho" aria-hidden="true" />

        <div className="destinos__busca-topo">
          <div>
            <span className="destinos__eyebrow">
              <Icone nome="pin" /> Guia de viagem
            </span>
            <h2 id="destinos-busca-titulo" className="destinos__busca-titulo">
              {nomeCliente ? `${nomeCliente}, para onde vamos?` : 'Para onde vamos?'}
            </h2>
            <p className="destinos__busca-sub">Digite o nome do destino ou escolha um atalho para abrir o guia.</p>
          </div>

          {!carregandoLista && destinos.length > 0 && (
            <div className="destinos__contagem" aria-label={`${destinos.length} destinos com guia disponível`}>
              <strong>{String(destinos.length).padStart(2, '0')}</strong>
              <span>{destinos.length === 1 ? 'destino com guia' : 'destinos com guia'}</span>
            </div>
          )}
        </div>

        <form className="destinos__form" onSubmit={enviar} noValidate>
          <label htmlFor="destino-busca" className="destinos__label">
            Destino
          </label>
          <div className="destinos__linha">
            <div className={`destinos__campo${campoVazio ? ' is-erro' : ''}`}>
              <span className="destinos__campo-icone">
                <Icone nome="busca" />
              </span>
              <input
                id="destino-busca"
                ref={campoBusca}
                className="destinos__input"
                type="text"
                list="destinos-lista"
                maxLength={120}
                placeholder="Ex.: Lisboa, Santiago"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                autoComplete="off"
                aria-invalid={campoVazio || undefined}
                aria-describedby={campoVazio ? 'destinos-aviso' : undefined}
              />
              {busca ? (
                <button type="button" className="destinos__limpar" onClick={limpar} aria-label="Limpar busca">
                  <Icone nome="limpar" />
                </button>
              ) : (
                <kbd className="destinos__atalho" aria-hidden="true">
                  /
                </kbd>
              )}
              <datalist id="destinos-lista">
                {destinos.map((item) => (
                  <option key={item.id} value={item.destino} />
                ))}
              </datalist>
            </div>

            <button type="submit" className="destinos__consultar" disabled={buscando}>
              {buscando ? (
                <>
                  <span className="destinos__spinner" aria-hidden="true" /> Buscando...
                </>
              ) : (
                'Consultar'
              )}
            </button>
            <button
              type="button"
              className="destinos__surpresa"
              onClick={surpreender}
              disabled={buscando || destinos.length === 0}
              title="Abrir o guia de um destino sorteado"
            >
              <Icone nome="dado" /> Me surpreenda
            </button>
          </div>
        </form>

        {(carregandoLista || sugestoes.length > 0) && (
          <div className="destinos__atalhos">
            <span className="destinos__atalhos-rotulo">Sugestões</span>
            <ul className="destinos__chips">
              {carregandoLista
                ? [0, 1, 2, 3].map((n) => <li key={n} className="destinos__chip destinos__chip--esqueleto" aria-hidden="true" />)
                : sugestoes.map((nome, i) => (
                    <li key={nome} style={{ '--i': i }}>
                      <button type="button" className="destinos__chip" onClick={() => escolher(nome)} disabled={buscando}>
                        {nome}
                      </button>
                    </li>
                  ))}
            </ul>
          </div>
        )}

        {recentes.length > 0 && (
          <div className="destinos__atalhos">
            <span className="destinos__atalhos-rotulo">
              <Icone nome="relogio" /> Recentes
            </span>
            <ul className="destinos__chips">
              {recentes.map((nome, i) => (
                <li key={nome} style={{ '--i': i }}>
                  <button type="button" className="destinos__chip destinos__chip--recente" onClick={() => escolher(nome)} disabled={buscando}>
                    {nome}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {erroLista && (
          <p className="destinos__erro" role="alert">
            <Icone nome="aviso" />
            <span>
              Não foi possível carregar a lista de destinos.{' '}
              <button type="button" className="destinos__link" onClick={() => setRecargaLista((n) => n + 1)}>
                Tentar novamente
              </button>
            </span>
          </p>
        )}
      </section>

      {(carregandoLista || destinos.length > 0) && (
        <DestinosCarrossel
          destinos={destinos}
          carregando={carregandoLista}
          buscando={buscando}
          ativoNome={destinoAtivo}
          onEscolher={escolher}
        />
      )}

      {campoVazio && (
        <p id="destinos-aviso" className="destinos__aviso" role="status">
          <Icone nome="info" />
          <span>Informe o destino que você quer consultar.</span>
        </p>
      )}

      {resultado?.tipo === 'erro' && (
        <p className="destinos__erro" role="alert">
          <Icone nome="aviso" />
          <span>
            {MSG_ERRO}{' '}
            <button type="button" className="destinos__link" onClick={() => consultar(ultimaBusca)}>
              Tentar novamente
            </button>
          </span>
        </p>
      )}

      {modalVisivel && (
        <DestinoInfoModal
          destino={ultimaBusca}
          dados={resultado.tipo === 'conteudo' ? resultado.dados : null}
          mensagemSemConteudo={MSG_SEM_CONTEUDO}
          onFechar={fecharModal}
        />
      )}
    </ClienteLayout>
  )
}

export default Destinos