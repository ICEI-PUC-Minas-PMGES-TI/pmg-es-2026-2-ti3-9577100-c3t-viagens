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
import { formatCurrencyCents } from '../../utils/format'
import { MODALIDADES } from '../../utils/viagem'
import './AdminViagens.css'

const MODAL_LABEL = Object.fromEntries(MODALIDADES.map((m) => [m.value, m.label]))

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
      { key: 'id', label: 'Nº', render: (row) => `#${row.id}` },
      { key: 'cliente', label: 'Cliente', render: (row) => nomePorClienteId[row.clienteId] ?? `Cliente #${row.clienteId}` },
      { key: 'destino', label: 'Destino' },
      { key: 'dataIda', label: 'Ida', render: (row) => formatarData(row.dataIda) },
      { key: 'dataVolta', label: 'Volta', render: (row) => formatarData(row.dataVolta) },
      {
        key: 'modalTransporte',
        label: 'Modal',
        render: (row) => <Badge tone="neutral">{MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte}</Badge>,
      },
      { key: 'companhia', label: 'Companhia' },
      { key: 'fornecedorNome', label: 'Fornecedor' },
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
                Atualizar
              </button>
              <button
                type="button"
                className="admin-viagens__row-action admin-viagens__row-action--danger"
                onClick={() => abrirExcluir(row)}
              >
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
        <Link to="/admin/reservas/nova" className="btn btn--primary cliente__btn">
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