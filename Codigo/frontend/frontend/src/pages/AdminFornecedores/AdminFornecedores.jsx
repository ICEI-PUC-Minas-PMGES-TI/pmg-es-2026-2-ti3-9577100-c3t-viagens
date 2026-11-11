import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import Badge from '../../components/Admin/Badge/Badge'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { alterarFornecedorAtivo, listarFornecedores } from '../../services/fornecedores'
import {
  FILTROS_SITUACAO,
  TIPO_LABEL,
  filtrarFornecedores,
  formatCnpj,
  formatarPercentual,
  resumirModalidades,
} from '../../utils/fornecedor'
import FornecedorModal from './FornecedorModal'
import './AdminFornecedores.css'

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

function AdminFornecedores() {
  const [fornecedores, setFornecedores] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [aviso, setAviso] = useState('')
  const [erroLista, setErroLista] = useState('')
  const [alterandoId, setAlterandoId] = useState(null)
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState('TODOS')
  const [modal, setModal] = useState(null)
  const [alternando, setAlternando] = useState(null)

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const lista = await listarFornecedores()
        if (ativo) {
          setFornecedores(lista ?? [])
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

  const filtrados = useMemo(
    () => filtrarFornecedores(fornecedores, { busca, situacao }),
    [fornecedores, busca, situacao],
  )
  const totalAtivos = fornecedores.filter((item) => item.ativo).length
  const filtrando = Boolean(busca.trim()) || situacao !== 'TODOS'

  function aoSalvar(mensagem) {
    setAviso(mensagem)
    setModal(null)
    setRecarga((n) => n + 1)
  }

  function aoNaoEncontrar(mensagem) {
    setAviso(`${mensagem} A lista foi atualizada.`)
    setModal(null)
    setRecarga((n) => n + 1)
  }

  async function alternarAtivo(fornecedor) {
    setAlternando(null)
    setAlterandoId(fornecedor.id)
    setErroLista('')
    try {
      const novo = !fornecedor.ativo
      await alterarFornecedorAtivo(fornecedor.id, novo)
      setAviso(
        novo
          ? `Fornecedor "${fornecedor.nome}" ativado. Ele já pode ser vinculado a novas viagens.`
          : `Fornecedor "${fornecedor.nome}" inativado. As viagens já vinculadas são mantidas.`,
      )
      setRecarga((n) => n + 1)
    } catch (erroAlterar) {
      setErroLista(erroAlterar.message)
      if (erroAlterar.status === 404) setRecarga((n) => n + 1)
    } finally {
      setAlterandoId(null)
    }
  }

  const colunas = [
    {
      key: 'nome',
      label: 'Fornecedor',
      render: (row) => (
        <div className="admin-fornecedores__celula">
          <span className="admin-fornecedores__avatar" aria-hidden="true">
            <Icone tamanho={16}>
              <rect x="5" y="3.5" width="14" height="17" rx="2" />
              <path d="M9 8h.01M13 8h.01M9 12h.01M13 12h.01M10 20.5v-4h4v4" />
            </Icone>
          </span>
          <div className="admin-fornecedores__nome">
            <strong>{row.nome}</strong>
            <span>{TIPO_LABEL[row.tipo] ?? row.tipo}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'cnpj',
      label: 'CNPJ',
      render: (row) => <span className="admin-fornecedores__cnpj">{formatCnpj(row.cnpj)}</span>,
    },
    {
      key: 'percentualComissao',
      label: 'Comissão',
      align: 'right',
      render: (row) => formatarPercentual(row.percentualComissao),
    },
    {
      key: 'emailSuporte',
      label: 'Suporte',
      render: (row) => (
        <div className="admin-fornecedores__suporte">
          <span>{row.emailSuporte || '—'}</span>
          {row.telefoneSuporte && <small>{row.telefoneSuporte}</small>}
        </div>
      ),
    },
    {
      key: 'modalidadesPagamento',
      label: 'Pagamento',
      render: (row) => resumirModalidades(row.modalidadesPagamento) || '—',
    },
    {
      key: 'situacao',
      label: 'Situação',
      render: (row) => (
        <Badge tone={row.ativo ? 'confirmada' : 'neutral'}>{row.ativo ? 'Ativo' : 'Inativo'}</Badge>
      ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-fornecedores__row-actions">
          <button type="button" className="admin-fornecedores__action" onClick={() => setModal({ fornecedor: row })}>
            <Icone>
              <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
            </Icone>
            Editar
          </button>
          <button
            type="button"
            className="admin-fornecedores__action"
            disabled={alterandoId === row.id}
            onClick={() => setAlternando(row)}
          >
            {row.ativo ? (
              <Icone>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M10 9v6M14 9v6" />
              </Icone>
            ) : (
              <Icone>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M10.5 8.8l5 3.2-5 3.2z" />
              </Icone>
            )}
            {row.ativo ? 'Inativar' : 'Ativar'}
          </button>
        </div>
      ),
    },
  ]

  let mensagemVazia = 'Nenhum fornecedor cadastrado ainda.'
  if (carregando) mensagemVazia = 'Carregando...'
  else if (filtrando) mensagemVazia = 'Nenhum fornecedor encontrado para esses filtros.'

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Conteúdo"
      title="Fornecedores e consolidadoras"
      subtitle="Cadastre os parceiros e o percentual de comissão de cada um."
      actions={
        <button type="button" className="btn btn--primary" onClick={() => setModal({ fornecedor: null })}>
          Novo fornecedor
        </button>
      }
    >
      {erro && <p className="admin-fornecedores__error">Não foi possível carregar os fornecedores: {erro}</p>}
      {erroLista && (
        <p className="admin-fornecedores__error" role="alert">
          Não foi possível alterar o fornecedor: {erroLista}
        </p>
      )}
      {aviso && <SuccessModal title="Fornecedor atualizado" message={aviso} onClose={() => setAviso('')} />}

      <ChartCard
        title="Fornecedores cadastrados"
        subtitle={`${fornecedores.length} fornecedor(es), ${totalAtivos} ativo(s)`}
      >
        <div className="admin-fornecedores__filtros">
          <div className="admin-fornecedores__busca">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M20 20l-4.6-4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Buscar por nome ou CNPJ"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              aria-label="Buscar fornecedor"
            />
          </div>
          <label className="admin-fornecedores__situacao">
            <span>Situação</span>
            <select value={situacao} onChange={(event) => setSituacao(event.target.value)}>
              {FILTROS_SITUACAO.map((filtro) => (
                <option key={filtro.value} value={filtro.value}>
                  {filtro.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <DataTable columns={colunas} rows={filtrados} emptyMessage={mensagemVazia} />
      </ChartCard>

      {modal && (
        <FornecedorModal
          fornecedor={modal.fornecedor}
          onFechar={() => setModal(null)}
          onSalvo={aoSalvar}
          onNaoEncontrado={aoNaoEncontrar}
        />
      )}

      {alternando && (
        <ConfirmModal
          title={alternando.ativo ? 'Inativar fornecedor' : 'Ativar fornecedor'}
          confirmLabel={alternando.ativo ? 'Inativar fornecedor' : 'Ativar fornecedor'}
          danger={alternando.ativo}
          onConfirm={() => alternarAtivo(alternando)}
          onCancel={() => setAlternando(null)}
          message={
            alternando.ativo ? (
              <>
                Deseja inativar <strong>{alternando.nome}</strong>? Ele deixa de aparecer para novas viagens, mas as
                viagens já vinculadas são mantidas e você pode reativá-lo depois.
              </>
            ) : (
              <>
                Deseja ativar <strong>{alternando.nome}</strong>? Ele volta a poder ser vinculado a novas viagens.
              </>
            )
          }
        />
      )}
    </AdminLayout>
  )
}

export default AdminFornecedores
