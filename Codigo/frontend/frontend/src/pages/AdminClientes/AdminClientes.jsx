import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { listarClientes, excluirCliente } from '../../services/clientes'
import NovoClienteModal from './NovoClienteModal'
import { listarViagensDoCliente } from '../../services/viagens'
import { listarSolicitacoesDoCliente } from '../../services/reservas'
import { formatCurrencyCents, formatDateTime } from '../../utils/format'
import './AdminClientes.css'

const STATUS_LABEL = {
  PENDENTE: 'Pendente',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

/** Formata uma data ISO ("YYYY-MM-DD") como "dd/mm/aaaa". */
function formatarData(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

/**
 * Lista de Clientes do painel Admin.
 *
 * Consome as rotas REST já existentes (ver src/services/clientes.js e
 * ClienteController no backend):
 *  - GET    /api/clientes      -> carregar a lista
 *  - DELETE /api/clientes/{id} -> excluir
 *
 * Regra de negócio: o Admin NÃO edita os dados do cliente — a edição é feita
 * pelo próprio cliente na tela "Meu perfil" (ver src/pages/Perfil/Perfil.jsx,
 * que usa PUT /api/clientes/{id}). Aqui o Admin só visualiza e gerencia
 * (excluir), conforme as ações que a API expõe para esse papel.
 *
 * "Ver" abre a ficha do cliente (UC02): os dados vêm da própria listagem (que já
 * traz o ClienteResponseDTO inteiro) e o histórico é carregado ao abrir, em
 * GET /api/viagens?clienteId= e GET /api/solicitacoes-reserva?clienteId=.
 * A ficha também oferece "Nova viagem", que abre /admin/reservas/nova com o
 * cliente já selecionado.
 */
function AdminClientes() {
  const navigate = useNavigate()
  const [clientes, setClientes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')

  const [clienteVisualizando, setClienteVisualizando] = useState(null)
  const clienteAbertoRef = useRef(null)
  const [historico, setHistorico] = useState({ carregando: false, erro: '', viagens: [], solicitacoes: [] })
  const [clienteExcluindo, setClienteExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')
  const [novoAberto, setNovoAberto] = useState(false)
  const [avisoCadastro, setAvisoCadastro] = useState('')

  async function carregarClientes() {
    setCarregando(true)
    try {
      const dados = await listarClientes()
      setClientes(dados ?? [])
      setErro('')
    } catch (erroCarregar) {
      setErro(erroCarregar.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarClientes()
  }, [])

  const clientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return clientes
    return clientes.filter(
      (cliente) =>
        cliente.nome?.toLowerCase().includes(termo) ||
        cliente.email?.toLowerCase().includes(termo) ||
        cliente.telefone?.toLowerCase().includes(termo),
    )
  }, [clientes, busca])

  async function abrirVisualizar(cliente) {
    clienteAbertoRef.current = cliente.id
    setClienteVisualizando(cliente)
    setHistorico({ carregando: true, erro: '', viagens: [], solicitacoes: [] })
    try {
      const [viagens, solicitacoes] = await Promise.all([
        listarViagensDoCliente(cliente.id),
        listarSolicitacoesDoCliente(cliente.id),
      ])
      // Ignora a resposta se outra ficha foi aberta (ou esta fechada) enquanto carregava.
      if (clienteAbertoRef.current !== cliente.id) return
      setHistorico({ carregando: false, erro: '', viagens: viagens ?? [], solicitacoes: solicitacoes ?? [] })
    } catch (erroHistorico) {
      if (clienteAbertoRef.current !== cliente.id) return
      setHistorico({ carregando: false, erro: erroHistorico.message, viagens: [], solicitacoes: [] })
    }
  }

  function abrirNovo() {
    setNovoAberto(true)
  }

  function fecharNovo() {
    setNovoAberto(false)
  }

  function aoCadastrar(criado) {
    setClientes((atual) => [criado, ...atual])
    setNovoAberto(false)
    setAvisoCadastro(
      criado.documentoMascarado
        ? `${criado.nome} foi cadastrado. Para entrar na área do cliente, ele define a senha em "Esqueci minha senha" na tela de login, com o e-mail e o CPF.`
        : `${criado.nome} foi cadastrado sem CPF. Sem o CPF ele não consegue definir a própria senha sozinho: fale com a equipe para completar o cadastro.`,
    )
  }

  function novaViagem(cliente) {
    navigate(`/admin/reservas/nova?clienteId=${cliente.id}`)
  }

  function abrirExcluir(cliente) {
    setClienteExcluindo(cliente)
    setErroExcluir('')
  }

  function fecharExcluir() {
    if (excluindo) return
    setClienteExcluindo(null)
  }

  async function confirmarExclusao() {
    setExcluindo(true)
    setErroExcluir('')
    try {
      await excluirCliente(clienteExcluindo.id)
      setClientes((atual) => atual.filter((c) => c.id !== clienteExcluindo.id))
      setClienteExcluindo(null)
    } catch (erroExcluirCliente) {
      setErroExcluir(erroExcluirCliente.message)
    } finally {
      setExcluindo(false)
    }
  }

  const COLUNAS = [
    { key: 'nome', label: 'Nome' },
    { key: 'email', label: 'E-mail' },
    { key: 'telefone', label: 'Telefone', render: (row) => row.telefone || '—' },
    { key: 'dataCadastro', label: 'Cadastrado em', render: (row) => formatDateTime(row.dataCadastro) },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-clientes__row-actions">
          <button type="button" className="admin-clientes__action" onClick={() => abrirVisualizar(row)}>
            Ver
          </button>
          <button
            type="button"
            className="admin-clientes__action admin-clientes__action--danger"
            onClick={() => abrirExcluir(row)}
          >
            Excluir
          </button>
        </div>
      ),
    },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Clientes"
      subtitle="Cadastre, visualize e gerencie os clientes da C3T Viagens. A edição dos dados é feita pelo próprio cliente, em seu perfil."
      actions={
        <>
          <button type="button" className="btn btn--primary" onClick={abrirNovo}>
            Novo cliente
          </button>
          <div className="admin-clientes__search">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M20 20l-4.6-4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Buscar por nome, e-mail ou telefone"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              aria-label="Buscar cliente"
            />
          </div>
        </>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar os clientes: {erro}</p>}

      {avisoCadastro && <SuccessModal title="Cliente cadastrado" message={avisoCadastro} onClose={() => setAvisoCadastro('')} />}

      <ChartCard
        title="Clientes cadastrados"
        subtitle={`${clientesFiltrados.length} de ${clientes.length} cliente(s)${busca ? ' (filtrado)' : ''}`}
      >
        <DataTable
          columns={COLUNAS}
          rows={clientesFiltrados}
          emptyMessage={
            carregando ? (
              'Carregando...'
            ) : busca ? (
              <>
                Nenhum cliente encontrado para essa busca.{' '}
                <button type="button" className="admin-clientes__action" onClick={abrirNovo}>
                  Cadastrar novo cliente
                </button>
              </>
            ) : (
              'Nenhum cliente cadastrado ainda.'
            )
          }
        />
      </ChartCard>

      {novoAberto && <NovoClienteModal onFechar={fecharNovo} onCadastrado={aoCadastrar} />}

      {clienteVisualizando && (
        <Modal
          title="Ficha do cliente"
          onClose={() => {
            clienteAbertoRef.current = null
            setClienteVisualizando(null)
          }}
          footer={
            <button type="button" className="btn btn--primary" onClick={() => novaViagem(clienteVisualizando)}>
              Nova viagem
            </button>
          }
        >
          <div className="admin-modal__details">
            <div className="admin-modal__detail-row">
              <span>Nome</span>
              <strong>{clienteVisualizando.nome}</strong>
            </div>
            <div className="admin-modal__detail-row">
              <span>E-mail</span>
              <strong>{clienteVisualizando.email}</strong>
            </div>
            <div className="admin-modal__detail-row">
              <span>Telefone</span>
              <strong>{clienteVisualizando.telefone || '—'}</strong>
            </div>
            <div className="admin-modal__detail-row">
              <span>CPF</span>
              <strong>{clienteVisualizando.documentoMascarado || '—'}</strong>
            </div>
            <div className="admin-modal__detail-row">
              <span>Preferências de viagem</span>
              <strong>{clienteVisualizando.preferencias || '—'}</strong>
            </div>
            <div className="admin-modal__detail-row">
              <span>Cadastrado em</span>
              <strong>{formatDateTime(clienteVisualizando.dataCadastro)}</strong>
            </div>
          </div>

          <div className="admin-clientes__historico">
            <h4>Histórico</h4>
            {historico.carregando && <p className="admin-clientes__historico-vazio">Carregando histórico...</p>}
            {historico.erro && (
              <p className="admin-modal__error admin-modal__error--form">
                Não foi possível carregar o histórico: {historico.erro}
              </p>
            )}
            {!historico.carregando && !historico.erro && (
              <>
                <h5>Viagens</h5>
                {historico.viagens.length === 0 ? (
                  <p className="admin-clientes__historico-vazio">Nenhuma viagem registrada.</p>
                ) : (
                  <ul className="admin-clientes__historico-lista">
                    {historico.viagens.map((viagem) => (
                      <li key={viagem.id}>
                        <strong>{viagem.destino}</strong>
                        <span>
                          {formatarData(viagem.dataIda)}
                          {viagem.dataVolta ? ` a ${formatarData(viagem.dataVolta)}` : ''} · {viagem.companhia} ·{' '}
                          {formatCurrencyCents(viagem.valor)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <h5>Solicitações de reserva</h5>
                {historico.solicitacoes.length === 0 ? (
                  <p className="admin-clientes__historico-vazio">Nenhuma solicitação registrada.</p>
                ) : (
                  <ul className="admin-clientes__historico-lista">
                    {historico.solicitacoes.map((solicitacao) => (
                      <li key={solicitacao.id}>
                        <strong>{solicitacao.destino}</strong>
                        <span>
                          {formatarData(solicitacao.dataIda)} ·{' '}
                          <Badge tone={solicitacao.status.toLowerCase()}>
                            {STATUS_LABEL[solicitacao.status] ?? solicitacao.status}
                          </Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </Modal>
      )}

      {clienteExcluindo && (
        <Modal
          title="Excluir cliente"
          onClose={fecharExcluir}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharExcluir} disabled={excluindo}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-clientes__btn-danger"
                onClick={confirmarExclusao}
                disabled={excluindo}
              >
                {excluindo ? 'Excluindo...' : 'Excluir cliente'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Tem certeza de que deseja excluir <strong>{clienteExcluindo.nome}</strong> ({clienteExcluindo.email})? Essa ação não pode
            ser desfeita.
          </p>
          {erroExcluir && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }}>
              {erroExcluir}
            </p>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminClientes