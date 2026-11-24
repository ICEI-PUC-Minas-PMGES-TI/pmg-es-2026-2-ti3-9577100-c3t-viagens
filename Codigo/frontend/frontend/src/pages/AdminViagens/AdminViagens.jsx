import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import EditarViagemModal from './EditarViagemModal'
import { listarClientes } from '../../services/clientes'
import { cancelarViagem, listarViagens } from '../../services/viagens'
import { rotaDaComissao } from '../../utils/comissao'
import { formatCurrencyCents } from '../../utils/format'
import { MODALIDADES } from '../../utils/viagem'
import './AdminViagens.css'

const MODAL_LABEL = Object.fromEntries(MODALIDADES.map((m) => [m.value, m.label]))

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

const ICONE_CALENDARIO = (
  <>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </>
)

/** Avião para modal aéreo, ônibus para rodoviário e uma rota genérica para os demais. */
function IconeModal({ modal, tamanho = 16 }) {
  const chave = String(modal ?? '').toUpperCase()
  if (chave.startsWith('AER')) {
    return (
      <Icone tamanho={tamanho}>
        <path d="M21 4L3 11l7 2.5L12.5 21 21 4zM10 13.5L21 4" />
      </Icone>
    )
  }
  if (chave.startsWith('ROD')) {
    return (
      <Icone tamanho={tamanho}>
        <rect x="5" y="4" width="14" height="13" rx="3" />
        <path d="M5 11h14M8 20v-3M16 20v-3M8.5 14h.01M15.5 14h.01" />
      </Icone>
    )
  }
  return (
    <Icone tamanho={tamanho}>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6" />
    </Icone>
  )
}

/** Formata uma data ISO ("YYYY-MM-DD") como "dd/mm/aaaa". */
function formatarData(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

/**
 * Listagem das viagens cadastradas, com as ações de atualizar e excluir
 * (cancelar) cada uma. O cadastro de uma nova viagem fica em
 * /admin/reservas/nova (AdminReservaNova).
 */
function AdminViagens() {
  const [clientes, setClientes] = useState([])

  const [viagens, setViagens] = useState([])
  const [carregandoViagens, setCarregandoViagens] = useState(true)
  const [erroViagens, setErroViagens] = useState('')

  // Edição (modal de atualizar) e exclusão (modal de confirmação) de viagens.
  const [viagemEditando, setViagemEditando] = useState(null)

  const [viagemExcluindo, setViagemExcluindo] = useState(null)
  const [erroExcluir, setErroExcluir] = useState('')
  const [excluindo, setExcluindo] = useState(false)
  const [avisoTabela, setAvisoTabela] = useState('')

  async function carregarViagens() {
    try {
      const dados = await listarViagens()
      // Mais recentes primeiro.
      setViagens([...(dados ?? [])].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)))
      setErroViagens('')
    } catch (erro) {
      setErroViagens(erro.message)
    } finally {
      setCarregandoViagens(false)
    }
  }

  function abrirEditar(viagem) {
    setViagemEditando(viagem)
    setAvisoTabela('')
  }

  function fecharEditar() {
    setViagemEditando(null)
  }

  function aoSalvar(atualizada) {
    setViagens((atual) => atual.map((v) => (v.id === atualizada.id ? atualizada : v)))
    setAvisoTabela(`A viagem #${atualizada.id} para ${atualizada.destino} foi atualizada.`)
    setViagemEditando(null)
  }

  function abrirExcluir(viagem) {
    setViagemExcluindo(viagem)
    setErroExcluir('')
    setAvisoTabela('')
  }

  function fecharExcluir() {
    if (excluindo) return
    setViagemExcluindo(null)
  }

  async function confirmarExclusao() {
    setExcluindo(true)
    setErroExcluir('')
    try {
      // O backend não tem DELETE: "excluir" cancela a viagem (status CANCELADA).
      const cancelada = await cancelarViagem(viagemExcluindo.id)
      setViagens((atual) => atual.map((v) => (v.id === cancelada.id ? cancelada : v)))
      setAvisoTabela(`A viagem #${cancelada.id} para ${cancelada.destino} foi excluída (cancelada).`)
      setViagemExcluindo(null)
    } catch (erro) {
      setErroExcluir(erro.message)
    } finally {
      setExcluindo(false)
    }
  }

  useEffect(() => {
    carregarViagens()
  }, [])

  // Os clientes só servem para mostrar o nome na tabela; se falhar, cai no "Cliente #id".
  useEffect(() => {
    async function carregar() {
      try {
        setClientes((await listarClientes()) ?? [])
      } catch {
        setClientes([])
      }
    }
    carregar()
  }, [])

  const nomePorClienteId = useMemo(
    () => Object.fromEntries(clientes.map((cliente) => [cliente.id, cliente.nome])),
    [clientes],
  )

  const colunasViagens = useMemo(
    () => [
      {
        key: 'id',
        label: 'Nº',
        render: (row) => (
          <span className="admin-viagens__info">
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
          <div className="admin-viagens__celula">
            <span className="admin-viagens__avatar" aria-hidden="true">
              <Icone tamanho={16}>
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
              </Icone>
            </span>
            <strong>{nomePorClienteId[row.clienteId] ?? `Cliente #${row.clienteId}`}</strong>
          </div>
        ),
      },
      {
        key: 'destino',
        label: 'Destino',
        render: (row) => (
          <div className="admin-viagens__celula">
            <span className="admin-viagens__avatar" aria-hidden="true">
              <IconeModal modal={row.modalTransporte} />
            </span>
            <strong>{row.destino}</strong>
          </div>
        ),
      },
      {
        key: 'dataIda',
        label: 'Ida',
        render: (row) => (
          <span className="admin-viagens__info">
            <Icone>{ICONE_CALENDARIO}</Icone>
            {formatarData(row.dataIda)}
          </span>
        ),
      },
      {
        key: 'dataVolta',
        label: 'Volta',
        render: (row) => (
          <span className="admin-viagens__info">
            <Icone>{ICONE_CALENDARIO}</Icone>
            {formatarData(row.dataVolta)}
          </span>
        ),
      },
      {
        key: 'modalTransporte',
        label: 'Modal',
        render: (row) => <Badge tone="neutral">{MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte}</Badge>,
      },
      {
        key: 'companhia',
        label: 'Companhia',
        render: (row) => (
          <span className="admin-viagens__info">
            <Icone>
              <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5V14a2 2 0 0 0 0-4V8.5zM14 7v10" />
            </Icone>
            {row.companhia || '—'}
          </span>
        ),
      },
      {
        key: 'fornecedorNome',
        label: 'Fornecedor',
        render: (row) =>
          row.fornecedorNome ? (
            <span className="admin-viagens__info">
              <Icone>
                <path d="M4 9l1.5-4.5h13L20 9M4 9v10h16V9M4 9h16M9.5 19v-5h5v5" />
              </Icone>
              {row.fornecedorNome}
            </span>
          ) : (
            '—'
          ),
      },
      { key: 'valor', label: 'Valor', align: 'right', render: (row) => formatCurrencyCents(row.valor) },
      {
        key: 'status',
        label: 'Status',
        render: (row) =>
          row.status === 'CANCELADA' ? (
            <Badge tone="cancelada">Cancelada</Badge>
          ) : (
            <Badge tone="confirmada">Confirmada</Badge>
          ),
      },
      {
        key: 'acoes',
        label: 'Ações',
        align: 'right',
        render: (row) =>
          row.status === 'CANCELADA' ? (
            <span className="admin-viagens__sem-acoes">—</span>
          ) : (
            <div className="admin-viagens__row-actions">
              <button type="button" className="admin-viagens__row-action" onClick={() => abrirEditar(row)}>
                <Icone>
                  <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                </Icone>
                Atualizar
              </button>
              <Link to={rotaDaComissao(row.id)} className="admin-viagens__row-action">
                <Icone>
                  <path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3.5-2 3-4.5 3-4.5-1.3-4.5-3" />
                </Icone>
                Comissão
              </Link>
              <button
                type="button"
                className="admin-viagens__row-action admin-viagens__row-action--danger"
                onClick={() => abrirExcluir(row)}
              >
                <Icone>
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                </Icone>
                Excluir
              </button>
            </div>
          ),
      },
    ],
    [nomePorClienteId],
  )

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Reservas"
      title="Ver viagens"
      subtitle="Consulte, atualize ou exclua as viagens registradas na C3T Viagens."
      actions={
        <Link to="/admin/reservas/nova" className="btn btn--primary cliente__btn admin-viagens__btn-icone">
          <Icone tamanho={16}>
            <path d="M12 5v14M5 12h14" />
          </Icone>
          Cadastrar viagem
        </Link>
      }
    >
      <ChartCard
        title="Viagens cadastradas"
        subtitle={carregandoViagens ? 'Carregando...' : `${viagens.length} viagem(ns) registrada(s)`}
      >
        {erroViagens && <p className="admin-dashboard__error">Não foi possível carregar as viagens: {erroViagens}</p>}
        {!erroViagens && (
          <DataTable
            columns={colunasViagens}
            rows={viagens}
            emptyMessage={carregandoViagens ? 'Carregando...' : 'Nenhuma viagem cadastrada até o momento.'}
          />
        )}
      </ChartCard>

      {viagemEditando && (
        <EditarViagemModal
          key={viagemEditando.id}
          viagem={viagemEditando}
          nomeCliente={nomePorClienteId[viagemEditando.clienteId] ?? `Cliente #${viagemEditando.clienteId}`}
          onFechar={fecharEditar}
          onSalva={aoSalvar}
        />
      )}

      {avisoTabela && <SuccessModal title="Viagem atualizada" message={avisoTabela} onClose={() => setAvisoTabela('')} />}

      {viagemExcluindo && (
        <Modal
          title="Excluir viagem"
          onClose={fecharExcluir}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharExcluir} disabled={excluindo}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-viagens__btn-danger"
                onClick={confirmarExclusao}
                disabled={excluindo}
              >
                {excluindo ? 'Excluindo...' : 'Excluir viagem'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Tem certeza de que deseja excluir a viagem <strong>#{viagemExcluindo.id}</strong> para{' '}
            <strong>{viagemExcluindo.destino}</strong> (
            {nomePorClienteId[viagemExcluindo.clienteId] ?? `Cliente #${viagemExcluindo.clienteId}`})? Ela será marcada
            como cancelada e permanecerá no histórico do cliente. Essa ação não pode ser desfeita.
          </p>
          {erroExcluir && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }} role="alert">
              {erroExcluir}
            </p>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminViagens