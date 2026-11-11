import { useEffect, useRef, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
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

  const trilhoRef = useRef(null)
  const [cardAtivo, setCardAtivo] = useState(0)
  const [noInicio, setNoInicio] = useState(true)
  const [noFim, setNoFim] = useState(false)

  function rolar(direcao) {
    const trilho = trilhoRef.current
    if (!trilho) return
    // Rola aproximadamente um "pedaço" visível por clique.
    trilho.scrollBy({ left: direcao * trilho.clientWidth * 0.8, behavior: 'smooth' })
  }

  // Atualiza setas (desabilitam nas pontas) e o ponto ativo conforme o trilho rola.
  function atualizarScroll() {
    const trilho = trilhoRef.current
    if (!trilho || !trilho.firstElementChild) {
      setNoInicio(true)
      setNoFim(true)
      return
    }
    const passo = trilho.firstElementChild.offsetWidth + 20 // largura do card + gap
    const fim = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4
    setNoInicio(trilho.scrollLeft <= 4)
    setNoFim(fim)
    setCardAtivo(fim ? trilho.children.length - 1 : Math.round(trilho.scrollLeft / passo))
  }

  function irPara(indice) {
    const trilho = trilhoRef.current
    const card = trilho?.children[indice]
    if (!card) return
    trilho.scrollTo({ left: card.offsetLeft - trilho.firstElementChild.offsetLeft, behavior: 'smooth' })
  }

  useEffect(() => {
    atualizarScroll()
    window.addEventListener('resize', atualizarScroll)
    return () => window.removeEventListener('resize', atualizarScroll)
  }, [destinos])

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

  function abrirExcluir(item) {
    setErroExcluir('')
    setExcluindo(item)
  }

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
        {destinos.length === 0 ? (
          <p className="admin-destinos__vazio">{carregando ? 'Carregando...' : 'Nenhum destino cadastrado ainda.'}</p>
        ) : (
          <div className="admin-destinos__carrossel">
            <button
              type="button"
              className="admin-destinos__seta admin-destinos__seta--prev"
              onClick={() => rolar(-1)}
              disabled={noInicio}
              aria-label="Destinos anteriores"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>

            <ul className="admin-destinos__trilho" ref={trilhoRef} onScroll={atualizarScroll}>
              {destinos.map((item, indice) => (
                <li key={item.id} className="admin-destinos__card" style={{ '--i': indice }}>
                  <div className="admin-destinos__card-midia">
                    {item.fotoUrl ? (
                      <img
                        className="admin-destinos__card-foto"
                        src={urlFotoDestino(item.fotoUrl)}
                        alt={`Foto de ${item.destino}`}
                        loading="lazy"
                      />
                    ) : (
                      <span className="admin-destinos__card-foto admin-destinos__card-foto--vazia">sem foto</span>
                    )}
                    <span className="admin-destinos__card-nome">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                      {item.destino}
                    </span>
                  </div>
                  <div className="admin-destinos__card-corpo">
                    <div className="admin-destinos__row-actions">
                      <button type="button" className="admin-destinos__action" onClick={() => abrirEditar(item)}>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                        </svg>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="admin-destinos__action admin-destinos__action--danger"
                        onClick={() => abrirExcluir(item)}
                      >
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                        </svg>
                        Excluir
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="admin-destinos__seta admin-destinos__seta--next"
              onClick={() => rolar(1)}
              disabled={noFim}
              aria-label="Próximos destinos"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>

            {destinos.length > 1 && (
              <div className="admin-destinos__pontos" role="tablist" aria-label="Navegação dos destinos">
                {destinos.map((item, indice) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={indice === cardAtivo}
                    aria-label={`Ir para ${item.destino}`}
                    className={`admin-destinos__ponto${indice === cardAtivo ? ' admin-destinos__ponto--ativo' : ''}`}
                    onClick={() => irPara(indice)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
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