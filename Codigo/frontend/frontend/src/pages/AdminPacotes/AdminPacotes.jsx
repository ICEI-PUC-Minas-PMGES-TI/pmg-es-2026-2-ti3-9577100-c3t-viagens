import { useEffect, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import Badge from '../../components/Admin/Badge/Badge'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { alterarPacoteAtivo, excluirPacote, listarPacotesAdmin } from '../../services/pacotes'
import { formatCurrencyCents } from '../../utils/format'
import { MODAL_LABEL } from '../../utils/viagem'
import { descreverJanela, situacaoDoPacote } from '../../utils/pacote'
import PacoteModal from './PacoteModal'
import './AdminPacotes.css'

const SITUACAO = {
  ATIVO: { label: 'Ativo', tone: 'confirmada' },
  INATIVO: { label: 'Inativo', tone: 'neutral' },
  VENCIDO: { label: 'Vencido', tone: 'atrasada' },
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

/** Avião para modal aéreo, ônibus para rodoviário e uma rota genérica para os demais. */
function IconeModal({ modal }) {
  const chave = String(modal ?? '').toUpperCase()
  if (chave.startsWith('AER')) {
    return (
      <Icone>
        <path d="M21 4L3 11l7 2.5L12.5 21 21 4zM10 13.5L21 4" />
      </Icone>
    )
  }
  if (chave.startsWith('ROD')) {
    return (
      <Icone>
        <rect x="5" y="4" width="14" height="13" rx="3" />
        <path d="M5 11h14M8 20v-3M16 20v-3M8.5 14h.01M15.5 14h.01" />
      </Icone>
    )
  }
  return (
    <Icone>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6" />
    </Icone>
  )
}

/**
 * Tela do Administrador para cadastrar os pacotes de viagem prontos. O cliente vê os pacotes
 * ativos (e dentro da vigência) em /area/pacotes e solicita um deles; a solicitação cai em
 * "Solicitações" e segue o fluxo normal (em análise, confirmação com cadastro da viagem e voucher).
 *
 * Pacote inativo ou vencido some para o cliente, mas continua aqui para ser reativado ou editado.
 * Excluir um pacote não afeta solicitações já feitas: elas guardam o nome e o preço do pedido.
 */
function AdminPacotes() {
  const [pacotes, setPacotes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [aviso, setAviso] = useState('')
  const [erroLista, setErroLista] = useState('')
  const [alterandoId, setAlterandoId] = useState(null)

  // Modal de criar/editar: null | { modo: 'criar' } | { modo: 'editar', pacote }
  const [modal, setModal] = useState(null)
  const [alternando, setAlternando] = useState(null)

  const [excluindo, setExcluindo] = useState(null)
  const [apagando, setApagando] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const lista = await listarPacotesAdmin()
        if (ativo) {
          setPacotes(lista ?? [])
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

  function abrirCriar() {
    setModal({ modo: 'criar' })
  }

  function abrirEditar(pacote) {
    setModal({ modo: 'editar', pacote })
  }

  function fecharModal() {
    setModal(null)
  }

  function aoSalvar(mensagem) {
    setAviso(mensagem)
    setModal(null)
    setRecarga((n) => n + 1)
  }

  function aoNaoEncontrar(mensagem) {
    // O pacote foi excluído por outra pessoa: atualiza a lista e fecha a edição.
    setAviso(`${mensagem} A lista foi atualizada.`)
    setModal(null)
    setRecarga((n) => n + 1)
  }

  async function alternarAtivo(pacote) {
    setAlternando(null)
    setAlterandoId(pacote.id)
    setErroLista('')
    try {
      const novo = !pacote.ativo
      await alterarPacoteAtivo(pacote.id, novo)
      setAviso(
        novo
          ? `Pacote "${pacote.nome}" ativado.${pacote.disponivelAte && situacaoDoPacote(pacote) === 'VENCIDO' ? ' Ele continua vencido: ajuste a data final para o cliente voltar a vê-lo.' : ' O cliente já pode solicitá-lo.'}`
          : `Pacote "${pacote.nome}" inativado. O cliente não o vê mais.`,
      )
      setRecarga((n) => n + 1)
    } catch (erroAlterar) {
      setErroLista(erroAlterar.message)
      if (erroAlterar.status === 404) setRecarga((n) => n + 1)
    } finally {
      setAlterandoId(null)
    }
  }

  async function confirmarExclusao() {
    setApagando(true)
    setErroExcluir('')
    try {
      await excluirPacote(excluindo.id)
      setPacotes((atual) => atual.filter((item) => item.id !== excluindo.id))
      setAviso(`Pacote "${excluindo.nome}" excluído.`)
      setExcluindo(null)
    } catch (erroApagar) {
      setErroExcluir(erroApagar.message)
      // Já excluído por outra pessoa: atualiza a lista para refletir isso.
      if (erroApagar.status === 404) setRecarga((n) => n + 1)
    } finally {
      setApagando(false)
    }
  }

  const colunas = [
    {
      key: 'nome',
      label: 'Pacote',
      render: (row) => (
        <div className="admin-pacotes__celula">
          <span className="admin-pacotes__avatar" aria-hidden="true">
            <Icone tamanho={16}>
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM4 7.5l8 4.5 8-4.5M12 12v9" />
            </Icone>
          </span>
          <div className="admin-pacotes__nome">
            <strong>{row.nome}</strong>
            <span>
              <Icone tamanho={12}>
                <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </Icone>
              {row.destino}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'duracaoNoites',
      label: 'Duração',
      render: (row) => (
        <span className="admin-pacotes__info">
          <Icone>
            <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
          </Icone>
          {row.duracaoNoites} {row.duracaoNoites === 1 ? 'noite' : 'noites'}
        </span>
      ),
    },
    {
      key: 'modalTransporte',
      label: 'Modal',
      render: (row) => (
        <span className="admin-pacotes__info">
          <IconeModal modal={row.modalTransporte} />
          {MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte}
        </span>
      ),
    },
    {
      key: 'valorPorPessoa',
      label: 'Por pessoa',
      align: 'right',
      render: (row) => formatCurrencyCents(row.valorPorPessoa),
    },
    {
      key: 'janela',
      label: 'Saídas',
      render: (row) => {
        const janela = descreverJanela(row)
        return (
          <span className="admin-pacotes__info">
            <Icone>
              <rect x="3.5" y="5" width="17" height="15" rx="3" />
              <path d="M3.5 10h17M8 3v4M16 3v4" />
            </Icone>
            {janela ? janela.replace('Saídas ', '') : 'Sem limite'}
          </span>
        )
      },
    },
    {
      key: 'situacao',
      label: 'Situação',
      render: (row) => {
        const situacao = SITUACAO[situacaoDoPacote(row)]
        return <Badge tone={situacao.tone}>{situacao.label}</Badge>
      },
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-pacotes__row-actions">
          <button type="button" className="admin-pacotes__action" onClick={() => abrirEditar(row)}>
            <Icone>
              <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
            </Icone>
            Editar
          </button>
          <button
            type="button"
            className="admin-pacotes__action"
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
          <button
            type="button"
            className="admin-pacotes__action admin-pacotes__action--danger"
            onClick={() => {
              setErroExcluir('')
              setExcluindo(row)
            }}
          >
            <Icone>
              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
            </Icone>
            Excluir
          </button>
        </div>
      ),
    },
  ]

  const totalDisponiveis = pacotes.filter((pacote) => situacaoDoPacote(pacote) === 'ATIVO').length

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Conteúdo"
      title="Pacotes de viagem"
      subtitle="Cadastre pacotes prontos para o cliente solicitar direto na área dele, sem montar a cotação do zero."
      actions={
        <button type="button" className="btn btn--primary" onClick={abrirCriar}>
          Novo pacote
        </button>
      }
    >
      {erro && <p className="admin-pacotes__error">Não foi possível carregar os pacotes: {erro}</p>}
      {erroLista && (
        <p className="admin-pacotes__error" role="alert">
          Não foi possível alterar o pacote: {erroLista}
        </p>
      )}
      {aviso && <SuccessModal title="Pacote atualizado" message={aviso} onClose={() => setAviso('')} />}

      <ChartCard
        title="Pacotes cadastrados"
        subtitle={`${pacotes.length} pacote(s), ${totalDisponiveis} disponível(is) para o cliente`}
      >
        <DataTable
          columns={colunas}
          rows={pacotes}
          emptyMessage={carregando ? 'Carregando...' : 'Nenhum pacote cadastrado ainda.'}
        />
      </ChartCard>

      {modal && (
        <PacoteModal
          key={modal.pacote?.id ?? 'novo'}
          pacote={modal.pacote}
          onFechar={fecharModal}
          onSalvo={aoSalvar}
          onNaoEncontrado={aoNaoEncontrar}
        />
      )}

      {alternando && (
        <ConfirmModal
          title={alternando.ativo ? 'Inativar pacote' : 'Ativar pacote'}
          confirmLabel={alternando.ativo ? 'Inativar pacote' : 'Ativar pacote'}
          danger={alternando.ativo}
          onConfirm={() => alternarAtivo(alternando)}
          onCancel={() => setAlternando(null)}
          message={
            alternando.ativo ? (
              <>
                Deseja inativar o pacote <strong>{alternando.nome}</strong>? O cliente deixará de vê-lo, mas você poderá
                reativá-lo depois.
              </>
            ) : (
              <>
                Deseja ativar o pacote <strong>{alternando.nome}</strong>? Se estiver dentro da vigência, o cliente já poderá
                solicitá-lo.
              </>
            )
          }
        />
      )}

      {excluindo && (
        <Modal
          title="Excluir pacote"
          onClose={() => !apagando && setExcluindo(null)}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={() => setExcluindo(null)} disabled={apagando}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-pacotes__btn-danger"
                onClick={confirmarExclusao}
                disabled={apagando}
              >
                {apagando ? 'Excluindo...' : 'Excluir pacote'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Tem certeza de que deseja excluir o pacote <strong>{excluindo.nome}</strong>? O cliente deixará de vê-lo e a ação não
            pode ser desfeita. As solicitações já feitas continuam como estão. Para só tirar o pacote do ar por um tempo, use
            “Inativar”.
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

export default AdminPacotes