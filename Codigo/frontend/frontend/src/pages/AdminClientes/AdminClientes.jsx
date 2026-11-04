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

/** Ícone de traço (24x24) usado na tabela. */
function Icone({ tamanho = 14, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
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
    {
      key: 'nome',
      label: 'Nome',
      render: (row) => (
        <div className="admin-clientes__nome">
          <span className="admin-clientes__avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
            </svg>
          </span>
          <strong>{row.nome}</strong>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'E-mail',
      render: (row) => (
        <span className="admin-clientes__info">
          <Icone>
            <rect x="3" y="5.5" width="18" height="13" rx="3" />
            <path d="M3.5 8l8.5 6 8.5-6" />
          </Icone>
          {row.email}
        </span>
      ),
    },
    {
      key: 'telefone',
      label: 'Telefone',
      render: (row) =>
        row.telefone ? (
          <span className="admin-clientes__info">
            <Icone>
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
            </Icone>
            {row.telefone}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'dataCadastro',
      label: 'Cadastrado em',
      render: (row) => (
        <span className="admin-clientes__info">
          <Icone>
            <rect x="3.5" y="5" width="17" height="15" rx="3" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
          </Icone>
          {formatDateTime(row.dataCadastro)}
        </span>
      ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-clientes__row-actions">
          <button type="button" className="admin-clientes__action" onClick={() => abrirVisualizar(row)}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Ver
          </button>
          <button
            type="button"
            className="admin-clientes__action admin-clientes__action--danger"
            onClick={() => abrirExcluir(row)}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
            </svg>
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
          <button type="button" className="btn btn--primary admin-clientes__btn-icone" onClick={abrirNovo}>
            <Icone tamanho={16}>
              <circle cx="10" cy="8" r="3.5" />
              <path d="M3.5 20c0-3.6 2.9-6 6.5-6M18 13v6M15 16h6" />
            </Icone>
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
                  <Icone>
                    <path d="M12 5v14M5 12h14" />
                  </Icone>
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
            <button
              type="button"
              className="btn btn--primary admin-clientes__btn-icone"
              onClick={() => novaViagem(clienteVisualizando)}
            >
              <Icone tamanho={16}>
                <path d="M21 4L3 11l7 2.5L12.5 21 21 4zM10 13.5L21 4" />
              </Icone>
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