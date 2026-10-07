import { useEffect, useRef, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Modal from '../../components/Admin/Modal/Modal'
import {
  atualizarConteudoDestino,
  buscarConteudoDestino,
  cadastrarConteudoDestino,
  excluirConteudoDestino,
  listarDestinosComConteudo,
} from '../../services/conteudoDestinos'
import './AdminDestinos.css'

const MAX_DESTINO = 120
const MAX_TEXTO = 4000

const FORM_VAZIO = { destino: '', requisitosDocumentais: '', vistos: '', dicas: '' }

const CAMPOS_TEXTO = [
  { campo: 'requisitosDocumentais', rotulo: 'Requisitos documentais', placeholder: 'Ex.: passaporte válido por mais de 6 meses' },
  { campo: 'vistos', rotulo: 'Vistos', placeholder: 'Ex.: brasileiros não precisam de visto para até 90 dias' },
  { campo: 'dicas', rotulo: 'Dicas', placeholder: 'Ex.: leve adaptador de tomada' },
]

const MSG_NENHUM_TEXTO = 'Preencha ao menos um entre requisitos documentais, vistos e dicas.'

/** Mesmas regras do ConteudoDestinoService: destino obrigatório, limites de tamanho e ao menos um texto. */
function validar(form) {
  const erros = {}

  if (!form.destino.trim()) {
    erros.destino = 'Informe o destino.'
  } else if (form.destino.trim().length > MAX_DESTINO) {
    erros.destino = `O destino deve ter no máximo ${MAX_DESTINO} caracteres.`
  }

  CAMPOS_TEXTO.forEach(({ campo, rotulo }) => {
    if (form[campo].trim().length > MAX_TEXTO) {
      erros[campo] = `${rotulo} devem ter no máximo ${MAX_TEXTO} caracteres.`
    }
  })

  const nenhumTexto = CAMPOS_TEXTO.every(({ campo }) => !form[campo].trim())
  return { erros, nenhumTexto }
}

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
  const [form, setForm] = useState(FORM_VAZIO)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [carregandoTextos, setCarregandoTextos] = useState(false)
  const [textosProntos, setTextosProntos] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const [excluindo, setExcluindo] = useState(null)
  const [apagando, setApagando] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

  // Descarta a resposta de uma edição que já foi fechada ou substituída por outra.
  const aberturaAtual = useRef(0)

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

  // O aviso de sucesso some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!aviso) return undefined
    const timer = setTimeout(() => setAviso(''), 6000)
    return () => clearTimeout(timer)
  }, [aviso])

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
    setForm(FORM_VAZIO)
    setErros({})
    setErroGeral('')
    setCarregandoTextos(false)
    setTextosProntos(true)
    setModal({ modo: 'criar' })
  }

  async function abrirEditar(item) {
    const abertura = ++aberturaAtual.current
    setForm({ ...FORM_VAZIO, destino: item.destino })
    setErros({})
    setErroGeral('')
    setCarregandoTextos(true)
    setTextosProntos(false)
    setModal({ modo: 'editar', item })

    try {
      const conteudo = await buscarConteudoDestino(item.destino)
      if (abertura !== aberturaAtual.current) return
      setForm({
        destino: conteudo.destino ?? item.destino,
        requisitosDocumentais: conteudo.requisitosDocumentais ?? '',
        vistos: conteudo.vistos ?? '',
        dicas: conteudo.dicas ?? '',
      })
      setTextosProntos(true)
    } catch (erroBuscar) {
      if (abertura !== aberturaAtual.current) return
      setErroGeral(`Não foi possível carregar os textos atuais: ${erroBuscar.message}`)
    } finally {
      if (abertura === aberturaAtual.current) setCarregandoTextos(false)
    }
  }

  function fecharModal() {
    if (salvando) return
    aberturaAtual.current += 1
    setModal(null)
  }

  async function salvar(event) {
    event.preventDefault()
    // Defesa extra: o PUT substitui os textos, entao nunca salvar antes de carregar os atuais.
    if (bloqueado) return
    setErroGeral('')

    const { erros: errosEncontrados, nenhumTexto } = validar(form)
    if (Object.keys(errosEncontrados).length > 0 || nenhumTexto) {
      setErros(errosEncontrados)
      if (nenhumTexto) setErroGeral(MSG_NENHUM_TEXTO)
      return
    }

    const dados = {
      destino: form.destino.trim(),
      requisitosDocumentais: form.requisitosDocumentais.trim(),
      vistos: form.vistos.trim(),
      dicas: form.dicas.trim(),
    }

    setSalvando(true)
    try {
      if (modal.modo === 'editar') {
        await atualizarConteudoDestino(modal.item.id, dados)
        setAviso(`Conteúdo de "${dados.destino}" atualizado.`)
      } else {
        await cadastrarConteudoDestino(dados)
        setAviso(`Conteúdo de "${dados.destino}" cadastrado.`)
      }
      aberturaAtual.current += 1
      setModal(null)
      setRecarga((n) => n + 1)
    } catch (erroSalvar) {
      if (erroSalvar.campo === 'requisitosDocumentais' && erroSalvar.message === MSG_NENHUM_TEXTO) {
        // O backend aponta este erro no primeiro texto, mas ele vale para os três.
        setErroGeral(erroSalvar.message)
      } else if (erroSalvar.campo) {
        setErros({ [erroSalvar.campo]: erroSalvar.message })
      } else {
        setErroGeral(erroSalvar.message)
      }
      if (erroSalvar.status === 404) {
        // O destino foi excluído por outra pessoa: atualiza a lista e fecha a edição.
        setAviso(`${erroSalvar.message} A lista foi atualizada.`)
        aberturaAtual.current += 1
        setModal(null)
        setRecarga((n) => n + 1)
      }
    } finally {
      setSalvando(false)
    }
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

  const bloqueado = salvando || carregandoTextos || !textosProntos

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Conteúdo"
      title="Destinos"
      subtitle="Cadastre os requisitos documentais, vistos e dicas dos destinos que o cliente consulta no site."
      actions={
        <button type="button" className="btn btn--primary" onClick={abrirCriar}>
          Novo destino
        </button>
      }
    >
      {erro && <p className="admin-destinos__error">Não foi possível carregar os destinos: {erro}</p>}
      {aviso && (
        <p className="admin-destinos__notice" role="status">
          {aviso}
        </p>
      )}

      <ChartCard title="Destinos cadastrados" subtitle={`${destinos.length} destino(s) com conteúdo`}>
        <DataTable
          columns={colunas}
          rows={destinos}
          emptyMessage={carregando ? 'Carregando...' : 'Nenhum destino cadastrado ainda.'}
        />
      </ChartCard>

      {modal && (
        <Modal
          title={modal.modo === 'editar' ? `Editar destino: ${modal.item.destino}` : 'Novo destino'}
          onClose={fecharModal}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharModal} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" form="form-destino" className="btn btn--primary" disabled={bloqueado}>
                {salvando ? 'Salvando...' : carregandoTextos ? 'Carregando...' : 'Salvar'}
              </button>
            </>
          }
        >
          <form id="form-destino" className="admin-modal__form admin-destinos__form" onSubmit={salvar} noValidate>
            <fieldset className="admin-destinos__fieldset" disabled={!textosProntos}>
            <div className="admin-modal__field">
              <label htmlFor="destino-nome">Destino</label>
              <input
                id="destino-nome"
                type="text"
                maxLength={MAX_DESTINO}
                placeholder="Ex.: Lisboa"
                value={form.destino}
                onChange={alterarCampo('destino')}
                aria-invalid={Boolean(erros.destino)}
                aria-describedby={erros.destino ? 'destino-erro-nome' : undefined}
              />
              {erros.destino && (
                <span className="admin-modal__error" id="destino-erro-nome">
                  {erros.destino}
                </span>
              )}
            </div>

            {CAMPOS_TEXTO.map(({ campo, rotulo, placeholder }) => (
              <div className="admin-modal__field" key={campo}>
                <label htmlFor={`destino-${campo}`}>
                  {rotulo} <span className="admin-modal__optional">(opcional)</span>
                </label>
                <textarea
                  id={`destino-${campo}`}
                  rows={4}
                  maxLength={MAX_TEXTO}
                  placeholder={placeholder}
                  value={form[campo]}
                  onChange={alterarCampo(campo)}
                  aria-invalid={Boolean(erros[campo])}
                  aria-describedby={erros[campo] ? `destino-erro-${campo}` : undefined}
                />
                <span className="admin-destinos__count">
                  {form[campo].length}/{MAX_TEXTO}
                </span>
                {erros[campo] && (
                  <span className="admin-modal__error" id={`destino-erro-${campo}`}>
                    {erros[campo]}
                  </span>
                )}
              </div>
            ))}

            <p className="admin-destinos__dica">Preencha ao menos um dos três textos.</p>
            </fieldset>

            {erroGeral && (
              <p className="admin-modal__error admin-modal__error--form" role="alert">
                {erroGeral}
              </p>
            )}
          </form>
        </Modal>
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
