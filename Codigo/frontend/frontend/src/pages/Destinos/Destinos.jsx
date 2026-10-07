import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import { buscarConteudoDestino, listarDestinosComConteudo } from '../../services/conteudoDestinos'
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

/**
 * Página pública de consulta do conteúdo informativo de destinos (UC15): o cliente (ou visitante)
 * escolhe o destino e vê requisitos documentais, vistos e dicas cadastrados pela agência.
 *
 * São três situações diferentes, e a tela não as mistura:
 *  - destino com conteúdo: mostra só os blocos preenchidos;
 *  - destino sem conteúdo (backend responde 404): mostra o aviso e sugere falar com a agência;
 *  - falha ao carregar (rede, 500 etc.): mensagem genérica com "Tentar novamente".
 * O conteúdo é texto puro: aparece como texto (com quebras de linha), nunca como HTML.
 */
function Destinos() {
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

  function enviar(event) {
    event.preventDefault()
    consultar(busca)
  }

  function escolher(destino) {
    setBusca(destino)
    consultar(destino)
  }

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

        {destinos.length > 0 && (
          <div className="destinos__chips" role="group" aria-label="Destinos com informações cadastradas">
            {destinos.map((item) => (
              <button key={item.id} type="button" className="destinos__chip" onClick={() => escolher(item.destino)}>
                {item.destino}
              </button>
            ))}
          </div>
        )}
      </ChartCard>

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
