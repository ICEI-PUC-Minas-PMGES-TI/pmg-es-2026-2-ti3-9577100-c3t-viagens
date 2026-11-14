import { useMemo, useRef, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { ErroGrupo, Interruptor, Linha, Nota, ResumoLista } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import { atualizarFornecedor, buscarFornecedoresSimilares, cadastrarFornecedor } from '../../services/fornecedores'
import { mascaraTelefone } from '../../utils/format'
import {
  MAX_EMAIL,
  MAX_NOME,
  MODALIDADES_PAGAMENTO,
  TIPOS,
  TIPO_LABEL,
  formDoFornecedor,
  formFornecedorVazio,
  formatarPercentual,
  lerPercentual,
  mascaraCnpj,
  montarFornecedor,
  resumirModalidades,
  validarFornecedor,
} from '../../utils/fornecedor'

const ETAPAS = [
  {
    rotulo: 'Empresa',
    resumo: 'Nome, CNPJ e tipo',
    titulo: 'Quem é o parceiro?',
    descricao: 'Informe o nome da empresa, o CNPJ e se ela atua como fornecedor ou consolidadora.',
    campos: ['nome', 'cnpj', 'tipo'],
    foco: 'nome',
  },
  {
    rotulo: 'Contrato',
    resumo: 'Comissão e pagamento',
    titulo: 'Comissão e pagamento',
    descricao: 'Defina o percentual de comissão contratado e as formas de pagamento aceitas.',
    campos: ['percentualComissao', 'modalidadesPagamento'],
    foco: 'percentualComissao',
  },
  {
    rotulo: 'Suporte',
    resumo: 'Contato e situação',
    titulo: 'Contato de suporte',
    descricao: 'O contato é opcional e fica disponível para a equipe em caso de problemas com reservas.',
    campos: ['emailSuporte', 'telefoneSuporte'],
    foco: 'emailSuporte',
  },
]

/**
 * Cadastro e edição de fornecedor/consolidadora, em etapas. Ao salvar chama `onSalvo` com a mensagem
 * de sucesso; se o fornecedor foi excluído por outra pessoa durante a edição, chama `onNaoEncontrado`.
 * Se já existir um fornecedor com nome parecido, pede confirmação antes de gravar.
 */
function FornecedorModal({ fornecedor, onFechar, onSalvo, onNaoEncontrado }) {
  const editando = Boolean(fornecedor)
  const [form, setForm] = useState(() => (fornecedor ? formDoFornecedor(fornecedor) : formFornecedorVazio()))
  const [similares, setSimilares] = useState(null)
  const ignorarSimilares = useRef(false)

  const erros = useMemo(() => validarFornecedor(form), [form])

  async function salvar() {
    const corpo = montarFornecedor(form)
    const pularChecagem = ignorarSimilares.current
    ignorarSimilares.current = false

    const nomeMudou = !editando || corpo.nome !== fornecedor.nome
    if (nomeMudou && !pularChecagem) {
      let parecidos = []
      try {
        parecidos = (await buscarFornecedoresSimilares(corpo.nome, editando ? fornecedor.id : undefined)) ?? []
      } catch {
        parecidos = []
      }
      if (parecidos.length > 0) {
        setSimilares(parecidos)
        return false
      }
    }

    try {
      if (editando) await atualizarFornecedor(fornecedor.id, corpo)
      else await cadastrarFornecedor(corpo)
    } catch (erro) {
      if (erro.status === 404) {
        onNaoEncontrado(erro.message)
        return false
      }
      throw erro
    }
    onSalvo(`Fornecedor "${corpo.nome}" ${editando ? 'atualizado' : 'cadastrado'}.`)
    return true
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: salvar,
    navegacaoLivre: editando,
    idDe: (campo) => `fornecedor-${campo}`,
  })

  const alterar = (campo, mascara) => (event) => {
    const valor = mascara ? mascara(event.target.value) : event.target.value
    setForm((atual) => ({ ...atual, [campo]: valor }))
    w.alterou(campo)
  }

  const alternarModalidade = (valor) => {
    setForm((atual) => {
      const marcadas = atual.modalidadesPagamento.includes(valor)
        ? atual.modalidadesPagamento.filter((item) => item !== valor)
        : [...atual.modalidadesPagamento, valor]
      return { ...atual, modalidadesPagamento: marcadas }
    })
    w.tocar('modalidadesPagamento')()
    w.alterou('modalidadesPagamento')
  }

  function confirmarSimilar() {
    ignorarSimilares.current = true
    setSimilares(null)
    w.enviar()
  }

  const nomesSimilares = similares ? similares.map((item) => item.nome).join(', ') : ''

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="fornecedor-nome"
            rotulo="Nome da empresa"
            icone="building"
            type="text"
            maxLength={MAX_NOME}
            autoComplete="off"
            placeholder="Ex.: Consolidadora Alfa"
            value={form.nome}
            onChange={alterar('nome')}
            {...w.props('nome', form.nome)}
          />
          <Linha>
            <Campo
              id="fornecedor-cnpj"
              rotulo="CNPJ"
              icone="id"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="00.000.000/0000-00"
              value={form.cnpj}
              onChange={alterar('cnpj', mascaraCnpj)}
              {...w.props('cnpj', form.cnpj)}
            />
            <Campo
              id="fornecedor-tipo"
              rotulo="Tipo"
              icone="tag"
              controle="select"
              value={form.tipo}
              onChange={alterar('tipo')}
              {...w.props('tipo', form.tipo)}
            >
              <option value="">Selecione</option>
              {TIPOS.map((tipo) => (
                <option key={tipo.value} value={tipo.value}>
                  {tipo.label}
                </option>
              ))}
            </Campo>
          </Linha>
        </>
      )
    }

    if (etapa === 1) {
      return (
        <>
          <Campo
            id="fornecedor-percentualComissao"
            rotulo="Comissão contratual (%)"
            icone="money"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ex.: 12,5"
            dica="De 0 a 100, com até duas casas decimais."
            value={form.percentualComissao}
            onChange={alterar('percentualComissao')}
            {...w.props('percentualComissao', form.percentualComissao)}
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
            <ErroGrupo>{w.erroDe('modalidadesPagamento')}</ErroGrupo>
          </fieldset>
        </>
      )
    }

    const percentual = lerPercentual(form.percentualComissao)

    return (
      <>
        <Linha>
          <Campo
            id="fornecedor-emailSuporte"
            rotulo="E-mail de suporte"
            icone="mail"
            opcional
            type="email"
            maxLength={MAX_EMAIL}
            autoComplete="off"
            placeholder="suporte@empresa.com.br"
            value={form.emailSuporte}
            onChange={alterar('emailSuporte')}
            {...w.props('emailSuporte', form.emailSuporte)}
          />
          <Campo
            id="fornecedor-telefoneSuporte"
            rotulo="Telefone de suporte"
            icone="phone"
            opcional
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="(31) 98877-6655"
            value={form.telefoneSuporte}
            onChange={alterar('telefoneSuporte', mascaraTelefone)}
            {...w.props('telefoneSuporte', form.telefoneSuporte)}
          />
        </Linha>

        <Interruptor
          id="fornecedor-ativo"
          marcado={form.ativo}
          onChange={(ativo) => setForm((atual) => ({ ...atual, ativo }))}
          titulo="Fornecedor ativo"
          descricao="Fornecedor inativo não pode ser vinculado a novas viagens."
        />

        <ResumoLista
          desabilitado={w.enviando}
          onEditar={w.irPara}
          itens={[
            { rotulo: 'Empresa', valor: form.nome.trim(), etapa: 0 },
            { rotulo: 'CNPJ', valor: form.cnpj, etapa: 0 },
            { rotulo: 'Tipo', valor: TIPO_LABEL[form.tipo] ?? '', etapa: 0 },
            {
              rotulo: 'Comissão',
              valor: percentual.valor !== undefined ? formatarPercentual(percentual.valor) : '',
              etapa: 1,
            },
            { rotulo: 'Pagamento', valor: resumirModalidades(form.modalidadesPagamento), etapa: 1 },
          ]}
        />

        {!editando && <Nota>Depois de cadastrado, o fornecedor já pode ser vinculado a novas viagens.</Nota>}
      </>
    )
  }

  return (
    <>
      <Wizard
        w={w}
        variante="modal"
        formId="form-fornecedor"
        titulo={editando ? `Editar fornecedor: ${fornecedor.nome}` : 'Novo fornecedor'}
        conteudo={conteudo}
        rotuloFinal={editando ? 'Salvar fornecedor' : 'Cadastrar fornecedor'}
        rotuloEnviando="Salvando…"
        onCancelar={() => !w.enviando && onFechar()}
      />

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