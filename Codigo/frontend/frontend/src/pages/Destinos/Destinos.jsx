import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import { buscarConteudoDestino, listarDestinosComConteudo, urlFotoDestino } from '../../services/conteudoDestinos'
import { getClienteNome } from '../../services/sessao'
import { formatDateTime } from '../../utils/format'
import './Destinos.css'

// Mesmo texto do backend (ConteudoDestinoService) para destino sem conteúdo cadastrado.
const MSG_SEM_CONTEUDO =
  'Ainda não temos informações cadastradas para este destino. Entre em contato com a C3T Viagens para orientações.'
const MSG_ERRO = 'Não foi possível carregar as informações agora.'

const BLOCOS = [
  { campo: 'requisitosDocumentais', titulo: 'Requisitos documentais' },
  { campo: 'vistos', titulo: 'Vistos' },
  { campo: 'dicas', titulo: 'Dicas' },
]

function IconSeta({ direcao }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d={direcao === 'esquerda' ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Página pública de consulta do conteúdo informativo de destinos (UC15): o cliente (ou visitante)
 * escolhe o destino e vê requisitos documentais, vistos e dicas cadastrados pela agência.
 *
 * São três situações diferentes, e a tela não as mistura:
 *  - destino com conteúdo: mostra só os blocos preenchidos;
 *  - destino sem conteúdo (backend responde 404): mostra o aviso e sugere falar com a agência;
 *  - falha ao carregar (rede, 500 etc.): mensagem genérica com "Tentar novamente".
 * O conteúdo é texto puro: aparece como texto (com quebras de linha), nunca como HTML.
 *
 * Fotos: cada destino pode ter uma foto de capa (cadastrada pelo admin). Os destinos ficam num
 * carrossel de cartões (setas, rolagem por toque/trackpad e animação ao passar o mouse); a foto
 * também aparece em destaque no topo do resultado. Sem foto, o cartão usa um fundo em degradê.
 *
 * Link direto: /destinos?destino=Lisboa já abre a consulta desse destino (usado pela vitrine da home).
 */

function Destinos() {
  const [searchParams] = useSearchParams()
  const destinoDaUrl = searchParams.get('destino')

  const [destinos, setDestinos] = useState([])
  const [erroLista, setErroLista] = useState(false)
  const [recargaLista, setRecargaLista] = useState(0)

  const [busca, setBusca] = useState('')
  const [buscando, setBuscando] = useState(false)
  // null | { tipo: 'conteudo', dados } | { tipo: 'sem-conteudo' } | { tipo: 'erro' } | { tipo: 'vazio' }
  const [resultado, setResultado] = useState(null)
  const [ultimaBusca, setUltimaBusca] = useState('')

  // Descarta respostas antigas quando o usuário faz uma nova busca antes da anterior terminar.
  const buscaAtual = useRef(0)

  // Carrossel: as setas só ficam ativas quando ainda há cartões para o lado.
  const trilho = useRef(null)
  const [podeVoltar, setPodeVoltar] = useState(false)
  const [podeAvancar, setPodeAvancar] = useState(false)

  // Ao clicar num cartão, a página rola até o resultado (que aparece abaixo do carrossel).
  const resultadoRef = useRef(null)
  const rolarAoResultado = useRef(false)

  function atualizarSetas() {
    const el = trilho.current
    if (!el) return
    setPodeVoltar(el.scrollLeft > 4)
    setPodeAvancar(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  function rolar(direcao) {
    const el = trilho.current
    if (!el) return
    el.scrollBy({ left: direcao * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  useEffect(() => {
    const el = trilho.current
    if (!el) return undefined
    atualizarSetas()
    const observador = new ResizeObserver(atualizarSetas)
    observador.observe(el)
    return () => observador.disconnect()
  }, [destinos])

  useEffect(() => {
    if (!rolarAoResultado.current || !resultado || buscando) return
    rolarAoResultado.current = false
    resultadoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [resultado, buscando])

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const lista = await listarDestinosComConteudo()
        if (ativo) {
          setDestinos(lista ?? [])
          setErroLista(false)
        }
      } catch {
        if (ativo) setErroLista(true)
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [recargaLista])

  async function consultar(destino) {
    const nome = destino.trim()
    if (!nome) {
      // Invalida uma busca em andamento, para ela nao sobrescrever este aviso depois.
      buscaAtual.current += 1
      setBuscando(false)
      setResultado({ tipo: 'vazio' })
      return
    }

    const numero = ++buscaAtual.current
    setBuscando(true)
    setUltimaBusca(nome)
    try {
      const dados = await buscarConteudoDestino(nome)
      if (numero === buscaAtual.current) setResultado({ tipo: 'conteudo', dados })
    } catch (erro) {
      if (numero !== buscaAtual.current) return
      setResultado({ tipo: erro.status === 404 ? 'sem-conteudo' : 'erro' })
    } finally {
      if (numero === buscaAtual.current) setBuscando(false)
    }
  }

  // Vindo de um link com ?destino=, consulta o destino sozinho e rola até o resultado.
  useEffect(() => {
    if (!destinoDaUrl) return
    rolarAoResultado.current = true
    setBusca(destinoDaUrl)
    consultar(destinoDaUrl)
  }, [destinoDaUrl])

  function enviar(event) {
    event.preventDefault()
    consultar(busca)
  }

  function escolher(destino) {
    rolarAoResultado.current = true
    setBusca(destino)
    consultar(destino)
  }

  const destinoAtivo = resultado?.tipo === 'conteudo' ? resultado.dados.destino.toLowerCase() : null
  const blocosPreenchidos = resultado?.tipo === 'conteudo' ? BLOCOS.filter((bloco) => resultado.dados[bloco.campo]) : []

  return (
    <ClienteLayout
      nome={getClienteNome()}
      activeKey="destinos"
      eyebrow="Informações de viagem"
      title="Destinos"
      subtitle="Consulte os documentos exigidos, os vistos e as dicas dos destinos que a agência já cadastrou."
    >
      <ChartCard title="Buscar destino" subtitle="Digite o nome ou escolha um destino da lista.">
        <form className="destinos__form" onSubmit={enviar} noValidate>
          <label htmlFor="destino-busca" className="destinos__label">
            Destino
          </label>
          <div className="destinos__linha">
            <input
              id="destino-busca"
              className="destinos__input"
              type="text"
              list="destinos-lista"
              maxLength={120}
              placeholder="Ex.: Lisboa, Santiago"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              autoComplete="off"
            />
            <datalist id="destinos-lista">
              {destinos.map((item) => (
                <option key={item.id} value={item.destino} />
              ))}
            </datalist>
            <button type="submit" className="btn btn--primary" disabled={buscando}>
              {buscando ? 'Buscando...' : 'Consultar'}
            </button>
          </div>
        </form>

        {erroLista && (
          <p className="destinos__erro" role="alert">
            Não foi possível carregar a lista de destinos.{' '}
            <button type="button" className="destinos__link" onClick={() => setRecargaLista((n) => n + 1)}>
              Tentar novamente
            </button>
          </p>
        )}
      </ChartCard>

      {destinos.length > 0 && (
        <ChartCard
          title="Explore os destinos"
          subtitle="Deslize pelos destinos e clique em um para ver os documentos, vistos e dicas."
          legend={
            <div className="destinos__setas">
              <button type="button" className="destinos__seta" onClick={() => rolar(-1)} disabled={!podeVoltar} aria-label="Destinos anteriores">
                <IconSeta direcao="esquerda" />
              </button>
              <button type="button" className="destinos__seta" onClick={() => rolar(1)} disabled={!podeAvancar} aria-label="Próximos destinos">
                <IconSeta direcao="direita" />
              </button>
            </div>
          }
        >
          <div
            ref={trilho}
            className="destinos__trilho"
            role="group"
            aria-roledescription="carrossel"
            aria-label="Destinos com informações cadastradas"
            onScroll={atualizarSetas}
          >
            {destinos.map((item, indice) => {
              const ativo = destinoAtivo === item.destino.toLowerCase()
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`destinos__card${ativo ? ' is-ativo' : ''}`}
                  style={{ '--i': Math.min(indice, 8) }}
                  aria-pressed={ativo}
                  onClick={() => escolher(item.destino)}
                >
                  {item.fotoUrl ? (
                    <img
                      className="destinos__card-foto"
                      src={urlFotoDestino(item.fotoUrl)}
                      alt=""
                      loading="lazy"
                      draggable="false"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <span className="destinos__card-inicial" aria-hidden="true">
                      {item.destino.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="destinos__card-info">
                    <span className="destinos__card-nome">{item.destino}</span>
                    <span className="destinos__card-dica">
                      {ativo ? 'Exibindo agora' : 'Ver informações'} <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </ChartCard>
      )}

      <div ref={resultadoRef} className="destinos__ancora" />

      {resultado?.tipo === 'vazio' && (
        <p className="destinos__aviso" role="status">
          Informe o destino que você quer consultar.
        </p>
      )}

      {resultado?.tipo === 'sem-conteudo' && (
        <div className="destinos__aviso" role="status">
          <p>{MSG_SEM_CONTEUDO}</p>
          <p>
            <a href="/#contato">Falar com a agência</a> · <Link to="/reserva">Solicitar uma reserva</Link>
          </p>
        </div>
      )}

      {resultado?.tipo === 'erro' && (
        <p className="destinos__erro" role="alert">
          {MSG_ERRO}{' '}
          <button type="button" className="destinos__link" onClick={() => consultar(ultimaBusca)}>
            Tentar novamente
          </button>
        </p>
      )}

      {resultado?.tipo === 'conteudo' && (
        <>
          {resultado.dados.fotoUrl && (
            <figure className="destinos__capa">
              <img
                src={urlFotoDestino(resultado.dados.fotoUrl)}
                alt={`Foto de ${resultado.dados.destino}`}
                onError={(event) => {
                  event.currentTarget.parentElement.style.display = 'none'
                }}
              />
              <figcaption>{resultado.dados.destino}</figcaption>
            </figure>
          )}
          {blocosPreenchidos.map((bloco) => (
            <ChartCard key={bloco.campo} title={bloco.titulo} subtitle={resultado.dados.destino}>
              <p className="destinos__texto">{resultado.dados[bloco.campo]}</p>
            </ChartCard>
          ))}
          <p className="destinos__atualizado">Atualizado em {formatDateTime(resultado.dados.atualizadoEm)}</p>
        </>
      )}
    </ClienteLayout>
  )
}

export default Destinos