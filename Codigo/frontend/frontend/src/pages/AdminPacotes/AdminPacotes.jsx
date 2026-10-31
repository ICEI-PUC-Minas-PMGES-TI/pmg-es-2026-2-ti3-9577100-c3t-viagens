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
        <div className="admin-pacotes__nome">
          <strong>{row.nome}</strong>
          <span>{row.destino}</span>
        </div>
      ),
    },
    {
      key: 'duracaoNoites',
      label: 'Duração',
      render: (row) => `${row.duracaoNoites} ${row.duracaoNoites === 1 ? 'noite' : 'noites'}`,
    },
    { key: 'modalTransporte', label: 'Modal', render: (row) => MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte },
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
        return janela ? janela.replace('Saídas ', '') : 'Sem limite'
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
            Editar
          </button>
          <button
            type="button"
            className="admin-pacotes__action"
            disabled={alterandoId === row.id}
            onClick={() => setAlternando(row)}
          >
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