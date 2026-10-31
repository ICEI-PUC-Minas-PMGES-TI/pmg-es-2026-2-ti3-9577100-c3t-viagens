import { useEffect, useRef, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import Badge from '../../components/Admin/Badge/Badge'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import {
  alterarPacoteAtivo,
  atualizarPacote,
  cadastrarPacote,
  excluirPacote,
  listarPacotesAdmin,
} from '../../services/pacotes'
import { formatCurrencyCents } from '../../utils/format'
import { MODAL_LABEL } from '../../utils/viagem'
import {
  FORM_PACOTE_INICIAL,
  MAX_COMPANHIA,
  MAX_DESTINO,
  MAX_FORNECEDOR,
  MAX_NOITES,
  MAX_NOME,
  MAX_TEXTO,
  MIN_NOITES,
  MODALIDADES,
  dadosDoPacote,
  descreverJanela,
  formDoPacote,
  situacaoDoPacote,
  validarPacote,
} from '../../utils/pacote'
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
  const [form, setForm] = useState(FORM_PACOTE_INICIAL)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [confirmandoSalvar, setConfirmandoSalvar] = useState(false)
  const [alternando, setAlternando] = useState(null)

  const [excluindo, setExcluindo] = useState(null)
  const [apagando, setApagando] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

  // Ignora a resposta de um salvamento cujo modal já foi fechado.
  const aberturaAtual = useRef(0)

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

  function alterarCampo(campo) {
    return (event) => {
      const { value } = event.target
      setForm((atual) => ({ ...atual, [campo]: value }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
      setErroGeral('')
    }
  }

  function abrirCriar() {
    aberturaAtual.current += 1
    setForm(FORM_PACOTE_INICIAL)
    setErros({})
    setErroGeral('')
    setModal({ modo: 'criar' })
  }

  function abrirEditar(pacote) {
    aberturaAtual.current += 1
    setForm(formDoPacote(pacote))
    setErros({})
    setErroGeral('')
    setModal({ modo: 'editar', pacote })
  }

  function fecharModal() {
    if (salvando) return
    aberturaAtual.current += 1
    setModal(null)
  }

  async function salvar(event) {
    event.preventDefault()
    if (salvando) return
    setErroGeral('')

    const errosEncontrados = validarPacote(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    // Os dados são válidos: pede a confirmação antes de gravar.
    setConfirmandoSalvar(true)
  }

  async function confirmarSalvar() {
    setConfirmandoSalvar(false)
    if (salvando) return
    setErroGeral('')

    const abertura = aberturaAtual.current
    const dados = dadosDoPacote(form)
    const editando = modal.modo === 'editar'
    setSalvando(true)
    try {
      if (editando) await atualizarPacote(modal.pacote.id, dados)
      else await cadastrarPacote(dados)

      setAviso(`Pacote "${dados.nome}" ${editando ? 'atualizado' : 'cadastrado'}.`)
      if (abertura === aberturaAtual.current) {
        aberturaAtual.current += 1
        setModal(null)
      }
      setRecarga((n) => n + 1)
    } catch (erroSalvar) {
      if (abertura !== aberturaAtual.current) return
      if (erroSalvar.campo && erroSalvar.campo in FORM_PACOTE_INICIAL) {
        setErros({ [erroSalvar.campo]: erroSalvar.message })
      } else {
        setErroGeral(erroSalvar.message)
      }
      if (erroSalvar.status === 404) {
        // O pacote foi excluído por outra pessoa: atualiza a lista e fecha a edição.
        setAviso(`${erroSalvar.message} A lista foi atualizada.`)
        aberturaAtual.current += 1
        setModal(null)
        setRecarga((n) => n + 1)
      }
    } finally {
      setSalvando(false)
    }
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

  function campo(id, rotulo, { opcional = false, dica, children }) {
    return (
      <div className="admin-modal__field" key={id}>
        <label htmlFor={`pacote-${id}`}>
          {rotulo} {opcional && <span className="admin-modal__optional">(opcional)</span>}
        </label>
        {children}
        {dica && !erros[id] && <span className="admin-pacotes__dica">{dica}</span>}
        {erros[id] && (
          <span className="admin-modal__error" id={`pacote-erro-${id}`}>
            {erros[id]}
          </span>
        )}
      </div>
    )
  }

  function propsDoInput(id) {
    return {
      id: `pacote-${id}`,
      value: form[id],
      onChange: alterarCampo(id),
      'aria-invalid': Boolean(erros[id]),
      'aria-describedby': erros[id] ? `pacote-erro-${id}` : undefined,
    }
  }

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
        <Modal
          title={modal.modo === 'editar' ? `Editar pacote: ${modal.pacote.nome}` : 'Novo pacote'}
          onClose={fecharModal}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharModal} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" form="form-pacote" className="btn btn--primary" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </>
          }
        >
          <form id="form-pacote" className="admin-modal__form admin-pacotes__form" onSubmit={salvar} noValidate>
            {campo('nome', 'Nome do pacote', {
              children: (
                <input type="text" maxLength={MAX_NOME} placeholder="Ex.: Semana em Lisboa" {...propsDoInput('nome')} />
              ),
            })}

            {campo('destino', 'Destino', {
              dica: 'Se o destino tiver foto cadastrada em Destinos, ela aparece na capa do pacote.',
              children: <input type="text" maxLength={MAX_DESTINO} placeholder="Ex.: Lisboa" {...propsDoInput('destino')} />,
            })}

            <div className="admin-pacotes__grid">
              {campo('duracaoNoites', 'Duração (noites)', {
                dica: 'A volta é a data de ida mais as noites.',
                children: (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={MIN_NOITES}
                    max={MAX_NOITES}
                    step="1"
                    placeholder="Ex.: 7"
                    {...propsDoInput('duracaoNoites')}
                  />
                ),
              })}

              {campo('modalTransporte', 'Modal de transporte', {
                children: (
                  <select {...propsDoInput('modalTransporte')}>
                    <option value="">Selecione</option>
                    {MODALIDADES.map((modalidade) => (
                      <option key={modalidade.value} value={modalidade.value}>
                        {modalidade.label}
                      </option>
                    ))}
                  </select>
                ),
              })}
            </div>

            {campo('valorPorPessoa', 'Valor por pessoa (R$)', {
              dica: 'O valor estimado da solicitação é este valor vezes o número de passageiros.',
              children: (
                <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="Ex.: 5990.00" {...propsDoInput('valorPorPessoa')} />
              ),
            })}

            {campo('descricao', 'Descrição', {
              opcional: true,
              children: (
                <textarea
                  rows={4}
                  maxLength={MAX_TEXTO}
                  placeholder="Apresente o roteiro e o que torna o pacote especial."
                  {...propsDoInput('descricao')}
                />
              ),
            })}

            {campo('itensIncluidos', 'O que está incluso', {
              opcional: true,
              dica: 'Um item por linha. Ex.: Passagem aérea, Hotel 4 estrelas, Traslados.',
              children: (
                <textarea
                  rows={4}
                  maxLength={MAX_TEXTO}
                  placeholder={'Passagem aérea\nHotel com café da manhã\nTraslados'}
                  {...propsDoInput('itensIncluidos')}
                />
              ),
            })}

            <div className="admin-pacotes__grid">
              {campo('disponivelDe', 'Saídas a partir de', {
                opcional: true,
                children: <input type="date" {...propsDoInput('disponivelDe')} />,
              })}
              {campo('disponivelAte', 'Saídas até', {
                opcional: true,
                children: <input type="date" {...propsDoInput('disponivelAte')} />,
              })}
            </div>
            <p className="admin-pacotes__dica">
              Limita a data de ida que o cliente pode escolher. Depois da data final o pacote deixa de aparecer para o cliente.
            </p>

            <div className="admin-pacotes__grid">
              {campo('companhia', 'Companhia', {
                opcional: true,
                children: <input type="text" maxLength={MAX_COMPANHIA} placeholder="Ex.: TAP" {...propsDoInput('companhia')} />,
              })}
              {campo('fornecedorNome', 'Fornecedor/Consolidadora', {
                opcional: true,
                dica: 'Interno: o cliente não vê. Preenche a confirmação da viagem.',
                children: (
                  <input
                    type="text"
                    maxLength={MAX_FORNECEDOR}
                    placeholder="Ex.: Consolidadora Alfa"
                    {...propsDoInput('fornecedorNome')}
                  />
                ),
              })}
            </div>

            <label className="admin-pacotes__check">
              <input
                type="checkbox"
                checked={form.ativo}
                onChange={(event) => setForm((atual) => ({ ...atual, ativo: event.target.checked }))}
              />
              <span>Disponível para o cliente solicitar</span>
            </label>

            {erroGeral && (
              <p className="admin-modal__error admin-modal__error--form" role="alert">
                {erroGeral}
              </p>
            )}
          </form>
        </Modal>
      )}

      {confirmandoSalvar && modal && (
        <ConfirmModal
          title={modal.modo === 'editar' ? 'Atualizar pacote' : 'Cadastrar pacote'}
          confirmLabel={modal.modo === 'editar' ? 'Atualizar pacote' : 'Cadastrar pacote'}
          onConfirm={confirmarSalvar}
          onCancel={() => setConfirmandoSalvar(false)}
          message={
            modal.modo === 'editar' ? (
              <>
                Deseja salvar as alterações do pacote <strong>{form.nome.trim()}</strong>?
              </>
            ) : (
              <>
                Deseja cadastrar o pacote <strong>{form.nome.trim()}</strong>?
              </>
            )
          }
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