import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DestinosCarrossel from '../../components/Cliente/DestinosCarrossel/DestinosCarrossel'
import DestinoInfoModal from '../../components/Cliente/DestinoInfoModal/DestinoInfoModal'
import { buscarConteudoDestino, listarDestinosComConteudo } from '../../services/conteudoDestinos'
import { getClienteNome } from '../../services/sessao'
import './Destinos.css'

// Mesmo texto do backend (ConteudoDestinoService) para destino sem conteúdo cadastrado.
const MSG_SEM_CONTEUDO =
  'Ainda não temos informações cadastradas para este destino. Entre em contato com a C3T Viagens para orientações.'
const MSG_ERRO = 'Não foi possível carregar as informações agora.'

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

  // Descarta respostas antigas quando o usuário faz uma nova busca antes da anterior terminar.
  const buscaAtual = useRef(0)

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

  function fecharModal() {
    setModalAberto(false)
    setResultado(null)
  }

  const destinoAtivo = resultado?.tipo === 'conteudo' ? resultado.dados.destino.toLowerCase() : null
  const modalVisivel = modalAberto && (resultado?.tipo === 'conteudo' || resultado?.tipo === 'sem-conteudo')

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

      {(carregandoLista || destinos.length > 0) && (
        <DestinosCarrossel
          destinos={destinos}
          carregando={carregandoLista}
          buscando={buscando}
          ativoNome={destinoAtivo}
          onEscolher={escolher}
        />
      )}

      {resultado?.tipo === 'vazio' && (
        <p className="destinos__aviso" role="status">
          Informe o destino que você quer consultar.
        </p>
      )}

      {resultado?.tipo === 'erro' && (
        <p className="destinos__erro" role="alert">
          {MSG_ERRO}{' '}
          <button type="button" className="destinos__link" onClick={() => consultar(ultimaBusca)}>
            Tentar novamente
          </button>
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