import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { solicitacaoAberta } from '../../utils/solicitacao'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { buscarResumoDashboard } from '../../services/dashboard'
import { atualizarStatusSolicitacao } from '../../services/reservas'
import { formatDateShort } from '../../utils/format'
import './AdminSolicitacoes.css'

const STATUS_LABEL = {
  PENDENTE: 'Pendente',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

/** Ícones de traço (24x24) usados na tabela. */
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

/** >=5 dias em aberto é urgente, 2-4 é moderado, o resto é tranquilo. */
function urgenciaPorDiasEmAberto(dias) {
  if (dias >= 5) return 'alta'
  if (dias >= 2) return 'media'
  return 'baixa'
}

/** Colunas da lista; as ações dependem de estado da página, por isso é uma função. */
function criarColunas({ atualizandoId, aoPedirAnalise, aoPedirCancelamento }) {
  return [
    {
      key: 'id',
      label: 'Nº',
      render: (row) => (
        <span className="admin-solicitacoes__numero">
          <Icone>
            <path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6" />
          </Icone>
          {row.id}
        </span>
      ),
    },
    {
      key: 'cliente',
      label: 'Cliente',
      render: (row) => (
        <div className="admin-solicitacoes__celula">
          <span className="admin-solicitacoes__avatar" aria-hidden="true">
            <Icone tamanho={16}>
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
            </Icone>
          </span>
          <strong>{row.cliente}</strong>
        </div>
      ),
    },
    {
      key: 'destino',
      label: 'Destino',
      render: (row) => (
        <div className="admin-solicitacoes__celula">
          <span className="admin-solicitacoes__avatar admin-solicitacoes__avatar--destino" aria-hidden="true">
            <Icone tamanho={16}>
              <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </Icone>
          </span>
          <span>
            {row.destino}
            {row.pacoteNome && <span className="admin-solicitacoes__pacote">Pacote: {row.pacoteNome}</span>}
          </span>
        </div>
      ),
    },
    {
      key: 'dataIda',
      label: 'Ida',
      render: (row) => (
        <span className="admin-solicitacoes__numero">
          <Icone>
            <rect x="3.5" y="5" width="17" height="15" rx="3" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
          </Icone>
          {formatDateShort(row.dataIda)}
        </span>
      ),
    },
    {
      key: 'diasEmAberto',
      label: 'Em aberto',
      align: 'right',
      render: (row) => (
        <Badge tone={urgenciaPorDiasEmAberto(row.diasEmAberto)}>
          {row.diasEmAberto === 0 ? 'hoje' : row.diasEmAberto === 1 ? 'há 1 dia' : `há ${row.diasEmAberto} dias`}
        </Badge>
      ),
    },
    {
      key: 'status',
      label: 'Situação',
      render: (row) => <Badge tone={row.status.toLowerCase()}>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => {
        const ocupado = atualizandoId === row.id
        if (!solicitacaoAberta(row.status)) return 'Encerrada'
        return (
          <div className="admin-solicitacoes__row-actions">
            {row.status === 'PENDENTE' && (
              <button
                type="button"
                className="admin-solicitacoes__action"
                disabled={ocupado}
                onClick={() => aoPedirAnalise(row)}
              >
                <Icone>
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" />
                </Icone>
                Em análise
              </button>
            )}
            {row.status === 'EM_ANALISE' && !ocupado && (
              <Link
                className="admin-solicitacoes__action admin-solicitacoes__action--success"
                to={`/admin/reservas/nova?solicitacaoId=${row.id}`}
              >
                <Icone>
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </Icone>
                Confirmar e cadastrar viagem
              </Link>
            )}
            <button
              type="button"
              className="admin-solicitacoes__action admin-solicitacoes__action--danger"
              disabled={ocupado}
              onClick={() => aoPedirCancelamento(row)}
            >
              <Icone>
                <path d="M6 6l12 12M18 6L6 18" />
              </Icone>
              Cancelar
            </button>
          </div>
        )
      },
    },
  ]
}

/**
 * Tela do admin para gerenciar as solicitações de reserva em aberto
 * (PENDENTE e EM_ANALISE) e alterar o status de cada uma. Antes essas ações
 * ficavam dentro do dashboard; agora o dashboard só exibe a lista e aponta para cá.
 *
 * A lista vem de GET /api/dashboard/resumo (campo cotacoesPendentes), o mesmo
 * que o dashboard usa. A confirmacao abre o cadastro da viagem; os demais estados usam PATCH.
 */
function AdminSolicitacoes() {
  const [solicitacoes, setSolicitacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [filtro, setFiltro] = useState('TODAS')
  const [atualizandoId, setAtualizandoId] = useState(null)
  const [aviso, setAviso] = useState('')
  const [erroStatus, setErroStatus] = useState('')
  const [cancelando, setCancelando] = useState(null)
  const [analisando, setAnalisando] = useState(null)

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const dados = await buscarResumoDashboard(6)
        if (ativo) {
          setSolicitacoes(dados?.cotacoesPendentes ?? [])
          setErro('')
        }
      } catch (erroCarregar) {
        if (ativo) setErro(erroCarregar.message)
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [recarga])

  async function alterarStatus(solicitacao, novoStatus) {
    setAtualizandoId(solicitacao.id)
    setErroStatus('')
    try {
      await atualizarStatusSolicitacao(solicitacao.id, novoStatus)
      setAviso(
        `Solicitação #${solicitacao.id} marcada como "${STATUS_LABEL[novoStatus]}". O cliente já vê a mudança na área dele.`,
      )
      setCancelando(null)
      setAnalisando(null)
      setRecarga((n) => n + 1)
    } catch (erroAlterar) {
      setErroStatus(erroAlterar.message)
    } finally {
      setAtualizandoId(null)
    }
  }

  const colunas = useMemo(
    () =>
      criarColunas({
        atualizandoId,
        aoPedirAnalise: (solicitacao) => {
          setErroStatus('')
          setAnalisando(solicitacao)
        },
        aoPedirCancelamento: (solicitacao) => {
          setErroStatus('')
          setCancelando(solicitacao)
        },
      }),
    [atualizandoId],
  )

  const totalPendentes = solicitacoes.filter((s) => s.status === 'PENDENTE').length
  const totalEmAnalise = solicitacoes.filter((s) => s.status === 'EM_ANALISE').length

  const linhas = useMemo(
    () => (filtro === 'TODAS' ? solicitacoes : solicitacoes.filter((s) => s.status === filtro)),
    [solicitacoes, filtro],
  )

  const filtros = [
    { key: 'TODAS', label: `Todas (${solicitacoes.length})` },
    { key: 'PENDENTE', label: `Pendentes (${totalPendentes})` },
    { key: 'EM_ANALISE', label: `Em análise (${totalEmAnalise})` },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Reservas"
      title="Solicitações de reserva"
      subtitle="Acompanhe as solicitações dos clientes e altere a situação de cada uma."
      actions={
        <div className="admin-toggle" role="group" aria-label="Filtrar por situação">
          {filtros.map((f) => (
            <button key={f.key} type="button" className={f.key === filtro ? 'is-active' : ''} onClick={() => setFiltro(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar as solicitações: {erro}</p>}
      {erroStatus && !cancelando && !analisando && (
        <p className="admin-dashboard__error" role="alert">
          Não foi possível alterar o status: {erroStatus}
        </p>
      )}
      {aviso && <SuccessModal title="Situação atualizada" message={aviso} onClose={() => setAviso('')} />}

      <ChartCard title="Solicitações em aberto" subtitle={`${linhas.length} solicitação(ões) na lista`}>
        <DataTable
          columns={colunas}
          rows={linhas}
          emptyMessage={carregando ? 'Carregando...' : 'Nenhuma solicitação em aberto no momento.'}
        />
      </ChartCard>

      {analisando && (
        <ConfirmModal
          title="Colocar em análise"
          confirmLabel="Colocar em análise"
          loadingLabel="Atualizando..."
          loading={atualizandoId !== null}
          error={erroStatus}
          onConfirm={() => alterarStatus(analisando, 'EM_ANALISE')}
          onCancel={() => setAnalisando(null)}
          message={
            <>
              Deseja colocar a solicitação <strong>#{analisando.id}</strong> de <strong>{analisando.cliente}</strong> para{' '}
              <strong>{analisando.destino}</strong> em análise? O cliente verá a nova situação na área dele.
            </>
          }
        />
      )}

      {cancelando && (
        <Modal
          title="Cancelar solicitação"
          onClose={() => atualizandoId === null && setCancelando(null)}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={() => setCancelando(null)} disabled={atualizandoId !== null}>
                Voltar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-solicitacoes__btn-danger"
                onClick={() => alterarStatus(cancelando, 'CANCELADA')}
                disabled={atualizandoId !== null}
              >
                {atualizandoId !== null ? 'Cancelando...' : 'Cancelar solicitação'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Deseja cancelar a solicitação <strong>#{cancelando.id}</strong> de <strong>{cancelando.cliente}</strong> para{' '}
            <strong>{cancelando.destino}</strong>? O cliente verá a situação como "Cancelada" e ela sairá desta lista.
          </p>
          {erroStatus && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }} role="alert">
              {erroStatus}
            </p>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminSolicitacoes