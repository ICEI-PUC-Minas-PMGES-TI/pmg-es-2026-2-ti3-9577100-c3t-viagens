import { useEffect, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { excluirConteudoDestino, listarDestinosComConteudo, urlFotoDestino } from '../../services/conteudoDestinos'
import DestinoModal from './DestinoModal'
import './AdminDestinos.css'

/**
 * Tela do Administrador para cadastrar o conteúdo informativo dos destinos (UC15): listar, criar,
 * editar e excluir. O cliente consulta esse conteúdo em /destinos.
 *
 * Atenção ao editar: o PUT do backend SUBSTITUI os três textos (o que for enviado vazio apaga o
 * texto atual) e a lista só traz id e nome. Por isso, ao abrir a edição, os textos são buscados em
 * GET /busca e o botão "Salvar" fica bloqueado até eles carregarem; se a busca falhar, continua
 * bloqueado, para um salvamento não apagar o conteúdo sem querer.
 */
function AdminDestinos() {
  const [destinos, setDestinos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [aviso, setAviso] = useState('')

  // Modal de criar/editar: null | { modo: 'criar' } | { modo: 'editar', item }
  const [modal, setModal] = useState(null)

  const [excluindo, setExcluindo] = useState(null)
  const [apagando, setApagando] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const lista = await listarDestinosComConteudo()
        if (ativo) {
          setDestinos(lista ?? [])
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

  function abrirEditar(item) {
    setModal({ modo: 'editar', item })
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
    // O destino foi excluído por outra pessoa: atualiza a lista e fecha a edição.
    setAviso(`${mensagem} A lista foi atualizada.`)
    setModal(null)
    setRecarga((n) => n + 1)
  }

  async function confirmarExclusao() {
    setApagando(true)
    setErroExcluir('')
    try {
      await excluirConteudoDestino(excluindo.id)
      setDestinos((atual) => atual.filter((item) => item.id !== excluindo.id))
      setAviso(`Conteúdo de "${excluindo.destino}" excluído.`)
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
      key: 'foto',
      label: 'Foto',
      render: (row) =>
        row.fotoUrl ? (
          <img className="admin-destinos__miniatura" src={urlFotoDestino(row.fotoUrl)} alt={`Foto de ${row.destino}`} loading="lazy" />
        ) : (
          <span className="admin-destinos__miniatura admin-destinos__miniatura--vazia">sem foto</span>
        ),
    },
    { key: 'destino', label: 'Destino', render: (row) => <span className="admin-destinos__nome">{row.destino}</span> },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-destinos__row-actions">
          <button type="button" className="admin-destinos__action" onClick={() => abrirEditar(row)}>
            Editar
          </button>
          <button
            type="button"
            className="admin-destinos__action admin-destinos__action--danger"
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

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Conteúdo"
      title="Destinos"
      subtitle="Cadastre a foto, os requisitos documentais, vistos e dicas dos destinos que o cliente consulta no site."
      actions={
        <button type="button" className="btn btn--primary" onClick={abrirCriar}>
          Novo destino
        </button>
      }
    >
      {erro && <p className="admin-destinos__error">Não foi possível carregar os destinos: {erro}</p>}
      {aviso && <SuccessModal title="Destino salvo" message={aviso} onClose={() => setAviso('')} />}

      <ChartCard title="Destinos cadastrados" subtitle={`${destinos.length} destino(s) com conteúdo`}>
        <DataTable
          columns={colunas}
          rows={destinos}
          emptyMessage={carregando ? 'Carregando...' : 'Nenhum destino cadastrado ainda.'}
        />
      </ChartCard>

      {modal && (
        <DestinoModal
          key={modal.item?.id ?? 'novo'}
          modo={modal.modo}
          item={modal.item}
          onFechar={fecharModal}
          onSalvo={aoSalvar}
          onNaoEncontrado={aoNaoEncontrar}
          onRecarregar={() => setRecarga((n) => n + 1)}
        />
      )}

      {excluindo && (
        <Modal
          title="Excluir destino"
          onClose={() => !apagando && setExcluindo(null)}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={() => setExcluindo(null)} disabled={apagando}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-destinos__btn-danger"
                onClick={confirmarExclusao}
                disabled={apagando}
              >
                {apagando ? 'Excluindo...' : 'Excluir destino'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Tem certeza de que deseja excluir o conteúdo de <strong>{excluindo.destino}</strong>? O cliente deixará de ver essas
            informações e a ação não pode ser desfeita.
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

export default AdminDestinos