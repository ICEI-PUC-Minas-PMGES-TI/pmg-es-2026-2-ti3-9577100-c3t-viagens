import { useMemo, useState } from 'react'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import Campo from '../../components/Wizard/Campo'
import { Interruptor, Linha } from '../../components/Wizard/Pecas'
import '../../components/Wizard/wizard.css'
import { atualizarFornecedor, buscarFornecedoresSimilares, cadastrarFornecedor } from '../../services/fornecedores'
import { mascaraTelefone } from '../../utils/format'
import {
  MAX_EMAIL,
  MAX_NOME,
  MODALIDADES_PAGAMENTO,
  TIPOS,
  formDoFornecedor,
  formFornecedorVazio,
  mascaraCnpj,
  montarFornecedor,
  validarFornecedor,
} from '../../utils/fornecedor'

const CAMPOS = ['nome', 'cnpj', 'tipo', 'percentualComissao', 'emailSuporte', 'telefoneSuporte', 'modalidadesPagamento']

function FornecedorModal({ fornecedor, onFechar, onSalvo, onNaoEncontrado }) {
  const editando = Boolean(fornecedor)
  const [form, setForm] = useState(() => (fornecedor ? formDoFornecedor(fornecedor) : formFornecedorVazio()))
  const [tocados, setTocados] = useState({})
  const [tentou, setTentou] = useState(false)
  const [errosServidor, setErrosServidor] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [similares, setSimilares] = useState(null)

  const erros = useMemo(() => validarFornecedor(form), [form])

  const erroDe = (campo) => {
    if (!tentou && !tocados[campo]) return ''
    return erros[campo] || errosServidor[campo] || ''
  }

  const tocar = (campo) => () => setTocados((atual) => ({ ...atual, [campo]: true }))

  const alterar = (campo, mascara) => (event) => {
    const valor = mascara ? mascara(event.target.value) : event.target.value
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErrosServidor((atual) => ({ ...atual, [campo]: '' }))
    setErroGeral('')
  }

  const alternarModalidade = (valor) => {
    setForm((atual) => {
      const marcadas = atual.modalidadesPagamento.includes(valor)
        ? atual.modalidadesPagamento.filter((item) => item !== valor)
        : [...atual.modalidadesPagamento, valor]
      return { ...atual, modalidadesPagamento: marcadas }
    })
    setTocados((atual) => ({ ...atual, modalidadesPagamento: true }))
    setErrosServidor((atual) => ({ ...atual, modalidadesPagamento: '' }))
    setErroGeral('')
  }

  async function gravar() {
    setEnviando(true)
    setErroGeral('')
    try {
      const corpo = montarFornecedor(form)
      if (editando) await atualizarFornecedor(fornecedor.id, corpo)
      else await cadastrarFornecedor(corpo)
      onSalvo(`Fornecedor "${corpo.nome}" ${editando ? 'atualizado' : 'cadastrado'}.`)
    } catch (erro) {
      if (erro.status === 404) {
        onNaoEncontrado(erro.message)
      } else if (erro.campo && CAMPOS.includes(erro.campo)) {
        setErrosServidor((atual) => ({ ...atual, [erro.campo]: erro.message }))
        setTentou(true)
      } else {
        setErroGeral(erro.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  async function enviar(event) {
    event.preventDefault()
    if (enviando) return
    setTentou(true)
    setErroGeral('')
    if (Object.keys(erros).length > 0) {
      const primeiro = CAMPOS.find((campo) => erros[campo])
      document.getElementById(`fornecedor-${primeiro}`)?.focus()
      return
    }

    const nome = form.nome.trim()
    const nomeMudou = !editando || nome !== fornecedor.nome
    if (nomeMudou) {
      setEnviando(true)
      let parecidos = []
      try {
        parecidos = (await buscarFornecedoresSimilares(nome, editando ? fornecedor.id : undefined)) ?? []
      } catch {
        parecidos = []
      } finally {
        setEnviando(false)
      }
      if (parecidos.length > 0) {
        setSimilares(parecidos)
        return
      }
    }
    await gravar()
  }

  function confirmarSimilar() {
    setSimilares(null)
    gravar()
  }

  const nomesSimilares = similares ? similares.map((item) => item.nome).join(', ') : ''

  return (
    <>
      <Modal
        title={editando ? `Editar fornecedor: ${fornecedor.nome}` : 'Novo fornecedor'}
        onClose={() => !enviando && onFechar()}
        wide
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={onFechar} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" form="form-fornecedor" className="btn btn--primary" disabled={enviando}>
              {enviando ? 'Salvando…' : editando ? 'Salvar fornecedor' : 'Cadastrar fornecedor'}
            </button>
          </>
        }
      >
        <form id="form-fornecedor" className="wz admin-fornecedores__form" onSubmit={enviar} noValidate>
          <Campo
            id="fornecedor-nome"
            rotulo="Nome da empresa"
            icone="building"
            type="text"
            maxLength={MAX_NOME}
            placeholder="Ex.: Consolidadora Alfa"
            autoFocus
            value={form.nome}
            onChange={alterar('nome')}
            onBlur={tocar('nome')}
            erro={erroDe('nome')}
          />
          <Linha>
            <Campo
              id="fornecedor-cnpj"
              rotulo="CNPJ"
              icone="id"
              type="text"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              value={form.cnpj}
              onChange={alterar('cnpj', mascaraCnpj)}
              onBlur={tocar('cnpj')}
              erro={erroDe('cnpj')}
            />
            <Campo
              id="fornecedor-tipo"
              rotulo="Tipo"
              icone="tag"
              controle="select"
              value={form.tipo}
              onChange={alterar('tipo')}
              onBlur={tocar('tipo')}
              erro={erroDe('tipo')}
            >
              <option value="">Selecione</option>
              {TIPOS.map((tipo) => (
                <option key={tipo.value} value={tipo.value}>
                  {tipo.label}
                </option>
              ))}
            </Campo>
          </Linha>
          <Linha>
            <Campo
              id="fornecedor-percentualComissao"
              rotulo="Comissão contratual (%)"
              icone="money"
              type="text"
              inputMode="decimal"
              placeholder="Ex.: 12,5"
              dica="De 0 a 100, com até duas casas decimais."
              value={form.percentualComissao}
              onChange={alterar('percentualComissao')}
              onBlur={tocar('percentualComissao')}
              erro={erroDe('percentualComissao')}
            />
            <Campo
              id="fornecedor-telefoneSuporte"
              rotulo="Telefone de suporte"
              icone="phone"
              opcional
              type="tel"
              inputMode="tel"
              placeholder="(31) 98877-6655"
              value={form.telefoneSuporte}
              onChange={alterar('telefoneSuporte', mascaraTelefone)}
              onBlur={tocar('telefoneSuporte')}
              erro={erroDe('telefoneSuporte')}
            />
          </Linha>
          <Campo
            id="fornecedor-emailSuporte"
            rotulo="E-mail de suporte"
            icone="mail"
            opcional
            type="email"
            maxLength={MAX_EMAIL}
            placeholder="suporte@empresa.com.br"
            value={form.emailSuporte}
            onChange={alterar('emailSuporte')}
            onBlur={tocar('emailSuporte')}
            erro={erroDe('emailSuporte')}
          />

          <fieldset className="admin-fornecedores__modalidades" id="fornecedor-modalidadesPagamento" tabIndex={-1}>
            <legend>Modalidades de pagamento</legend>
            <div className="admin-fornecedores__opcoes">
              {MODALIDADES_PAGAMENTO.map((modalidade) => {
                const marcada = form.modalidadesPagamento.includes(modalidade.value)
                return (
                  <label
                    key={modalidade.value}
                    className={`admin-fornecedores__opcao${marcada ? ' is-marcada' : ''}`}
                    htmlFor={`fornecedor-modalidade-${modalidade.value}`}
                  >
                    <input
                      id={`fornecedor-modalidade-${modalidade.value}`}
                      type="checkbox"
                      checked={marcada}
                      onChange={() => alternarModalidade(modalidade.value)}
                    />
                    {modalidade.label}
                  </label>
                )
              })}
            </div>
            {erroDe('modalidadesPagamento') && (
              <p className="admin-fornecedores__erro-campo" role="alert">
                {erroDe('modalidadesPagamento')}
              </p>
            )}
          </fieldset>

          <Interruptor
            id="fornecedor-ativo"
            marcado={form.ativo}
            onChange={(ativo) => setForm((atual) => ({ ...atual, ativo }))}
            titulo="Fornecedor ativo"
            descricao="Fornecedor inativo não pode ser vinculado a novas viagens."
          />

          {erroGeral && (
            <p className="admin-modal__error admin-modal__error--form" role="alert">
              {erroGeral}
            </p>
          )}
        </form>
      </Modal>

      {similares && (
        <ConfirmModal
          title="Nome parecido com um cadastro existente"
          confirmLabel={editando ? 'Salvar mesmo assim' : 'Cadastrar mesmo assim'}
          onConfirm={confirmarSimilar}
          onCancel={() => setSimilares(null)}
          message={
            <>
              Já existe um fornecedor com nome parecido: <strong>{nomesSimilares}</strong>.{' '}
              {editando ? 'Salvar mesmo assim?' : 'Cadastrar mesmo assim?'}
            </>
          }
        />
      )}
    </>
  )
}

export default FornecedorModal
