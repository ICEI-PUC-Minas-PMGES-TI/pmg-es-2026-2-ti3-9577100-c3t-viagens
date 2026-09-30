import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Modal from '../../components/Admin/Modal/Modal'
import { listarClientes, excluirCliente } from '../../services/clientes'
import { formatDateTime } from '../../utils/format'
import './AdminClientes.css'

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
 * "Visualizar" não chama GET /api/clientes/{id} porque a listagem já traz
 * todos os campos do ClienteResponseDTO — evita uma requisição redundante.
 */
function AdminClientes() {
  const [clientes, setClientes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')

  const [clienteVisualizando, setClienteVisualizando] = useState(null)
  const [clienteExcluindo, setClienteExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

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

  function abrirVisualizar(cliente) {
    setClienteVisualizando(cliente)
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
      subtitle="Visualize e gerencie os clientes cadastrados na C3T Viagens. A edição dos dados é feita pelo próprio cliente, em seu perfil."
      actions={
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
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar os clientes: {erro}</p>}

      <ChartCard
        title="Clientes cadastrados"
        subtitle={`${clientesFiltrados.length} de ${clientes.length} cliente(s)${busca ? ' (filtrado)' : ''}`}
      >
        <DataTable
          columns={COLUNAS}
          rows={clientesFiltrados}
          emptyMessage={
            carregando ? 'Carregando...' : busca ? 'Nenhum cliente encontrado para essa busca.' : 'Nenhum cliente cadastrado ainda.'
          }
        />
      </ChartCard>

      {clienteVisualizando && (
        <Modal title="Detalhes do cliente" onClose={() => setClienteVisualizando(null)}>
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
              <span>Cadastrado em</span>
              <strong>{formatDateTime(clienteVisualizando.dataCadastro)}</strong>
            </div>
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