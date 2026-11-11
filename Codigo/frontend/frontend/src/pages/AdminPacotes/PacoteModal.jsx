import { useMemo, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Interruptor, Linha, ResumoLista } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import { atualizarPacote, cadastrarPacote } from '../../services/pacotes'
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
  formDoPacote,
  validarPacote,
} from '../../utils/pacote'

const ETAPAS = [
  {
    rotulo: 'Pacote',
    resumo: 'Nome e destino',
    titulo: 'Qual é o pacote?',
    descricao: 'Dê um nome que o cliente reconheça e informe o destino do roteiro.',
    campos: ['nome', 'destino'],
    foco: 'nome',
  },
  {
    rotulo: 'Viagem',
    resumo: 'Duração, modal e preço',
    titulo: 'Duração, transporte e preço',
    descricao: 'O valor estimado da solicitação é o valor por pessoa vezes o número de passageiros.',
    campos: ['duracaoNoites', 'modalTransporte', 'valorPorPessoa'],
    foco: 'duracaoNoites',
  },
  {
    rotulo: 'Conteúdo',
    resumo: 'Descrição e itens',
    titulo: 'O que o cliente vai ver',
    descricao: 'Apresente o roteiro e liste o que está incluso. Dá para completar depois.',
    campos: ['descricao', 'itensIncluidos'],
    foco: 'descricao',
    opcional: true,
  },
  {
    rotulo: 'Saídas',
    resumo: 'Vigência e parceiros',
    titulo: 'Saídas, parceiros e disponibilidade',
    descricao: 'Defina a janela de saídas, quem opera o pacote e se ele já aparece para o cliente.',
    campos: ['disponivelDe', 'disponivelAte', 'companhia', 'fornecedorNome'],
    foco: 'disponivelDe',
  },
]

/**
 * Cadastro e edição de pacote, em etapas. Ao salvar chama `onSalvo` com a mensagem de sucesso;
 * se o pacote foi excluído por outra pessoa durante a edição, chama `onNaoEncontrado`.
 */
function PacoteModal({ pacote, onFechar, onSalvo, onNaoEncontrado }) {
  const editando = Boolean(pacote)
  const [form, setForm] = useState(() => (pacote ? formDoPacote(pacote) : FORM_PACOTE_INICIAL))
  const erros = useMemo(() => validarPacote(form), [form])

  async function salvar() {
    const dados = dadosDoPacote(form)
    try {
      if (editando) await atualizarPacote(pacote.id, dados)
      else await cadastrarPacote(dados)
    } catch (erro) {
      if (erro.status === 404) {
        // O pacote foi excluído por outra pessoa: a tela atualiza a lista e fecha a edição.
        onNaoEncontrado(erro.message)
        return false
      }
      throw erro
    }
    onSalvo(`Pacote "${dados.nome}" ${editando ? 'atualizado' : 'cadastrado'}.`)
    return true
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: salvar,
    navegacaoLivre: editando,
    idDe: (campo) => `pacote-${campo}`,
  })

  const alterar = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
  }

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="pacote-nome"
            rotulo="Nome do pacote"
            icone="tag"
            type="text"
            maxLength={MAX_NOME}
            placeholder="Ex.: Semana em Lisboa"
            value={form.nome}
            onChange={alterar('nome')}
            {...w.props('nome', form.nome)}
          />
          <Campo
            id="pacote-destino"
            rotulo="Destino"
            icone="pin"
            type="text"
            maxLength={MAX_DESTINO}
            placeholder="Ex.: Lisboa"
            dica="Se o destino tiver foto cadastrada em Destinos, ela aparece na capa do pacote."
            value={form.destino}
            onChange={alterar('destino')}
            {...w.props('destino', form.destino)}
          />
        </>
      )
    }

    if (etapa === 1) {
      return (
        <>
          <Linha>
            <Campo
              id="pacote-duracaoNoites"
              rotulo="Duração (noites)"
              icone="clock"
              type="number"
              inputMode="numeric"
              min={MIN_NOITES}
              max={MAX_NOITES}
              step="1"
              placeholder="Ex.: 7"
              dica="A volta é a data de ida mais as noites."
              value={form.duracaoNoites}
              onChange={alterar('duracaoNoites')}
              {...w.props('duracaoNoites', form.duracaoNoites)}
            />
            <Campo
              id="pacote-modalTransporte"
              rotulo="Modal de transporte"
              icone="send"
              controle="select"
              value={form.modalTransporte}
              onChange={alterar('modalTransporte')}
              {...w.props('modalTransporte', form.modalTransporte)}
            >
              <option value="">Selecione</option>
              {MODALIDADES.map((modalidade) => (
                <option key={modalidade.value} value={modalidade.value}>
                  {modalidade.label}
                </option>
              ))}
            </Campo>
          </Linha>
          <Campo
            id="pacote-valorPorPessoa"
            rotulo="Valor por pessoa (R$)"
            icone="money"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="Ex.: 5990.00"
            value={form.valorPorPessoa}
            onChange={alterar('valorPorPessoa')}
            {...w.props('valorPorPessoa', form.valorPorPessoa)}
          />
        </>
      )
    }

    if (etapa === 2) {
      return (
        <>
          <Campo
            id="pacote-descricao"
            rotulo="Descrição"
            opcional
            controle="textarea"
            rows={4}
            maxLength={MAX_TEXTO}
            placeholder="Apresente o roteiro e o que torna o pacote especial."
            contador={`${form.descricao.length}/${MAX_TEXTO}`}
            value={form.descricao}
            onChange={alterar('descricao')}
            {...w.props('descricao', '')}
          />
          <Campo
            id="pacote-itensIncluidos"
            rotulo="O que está incluso"
            opcional
            controle="textarea"
            rows={4}
            maxLength={MAX_TEXTO}
            placeholder={'Passagem aérea\nHotel com café da manhã\nTraslados'}
            dica="Um item por linha."
            contador={`${form.itensIncluidos.length}/${MAX_TEXTO}`}
            value={form.itensIncluidos}
            onChange={alterar('itensIncluidos')}
            {...w.props('itensIncluidos', '')}
          />
        </>
      )
    }

    const valor = Number(form.valorPorPessoa)
    return (
      <>
        <Linha>
          <Campo
            id="pacote-disponivelDe"
            rotulo="Saídas a partir de"
            icone="calendar"
            opcional
            type="date"
            value={form.disponivelDe}
            onChange={alterar('disponivelDe')}
            {...w.props('disponivelDe', form.disponivelDe)}
          />
          <Campo
            id="pacote-disponivelAte"
            rotulo="Saídas até"
            icone="calendar"
            opcional
            type="date"
            value={form.disponivelAte}
            onChange={alterar('disponivelAte')}
            {...w.props('disponivelAte', form.disponivelAte)}
          />
        </Linha>
        <Linha>
          <Campo
            id="pacote-companhia"
            rotulo="Companhia"
            icone="building"
            opcional
            type="text"
            maxLength={MAX_COMPANHIA}
            placeholder="Ex.: TAP"
            value={form.companhia}
            onChange={alterar('companhia')}
            {...w.props('companhia', form.companhia)}
          />
          <Campo
            id="pacote-fornecedorNome"
            rotulo="Fornecedor/Consolidadora"
            icone="building"
            opcional
            type="text"
            maxLength={MAX_FORNECEDOR}
            placeholder="Ex.: Consolidadora Alfa"
            dica="Interno: o cliente não vê."
            value={form.fornecedorNome}
            onChange={alterar('fornecedorNome')}
            {...w.props('fornecedorNome', form.fornecedorNome)}
          />
        </Linha>

        <Interruptor
          id="pacote-ativo"
          marcado={form.ativo}
          onChange={(ativo) => setForm((atual) => ({ ...atual, ativo }))}
          titulo="Disponível para o cliente solicitar"
          descricao="Limita a data de ida que o cliente pode escolher. Depois da data final o pacote deixa de aparecer."
        />

        <ResumoLista
          desabilitado={w.enviando}
          onEditar={w.irPara}
          itens={[
            { rotulo: 'Pacote', valor: form.nome.trim(), etapa: 0 },
            { rotulo: 'Destino', valor: form.destino.trim(), etapa: 0 },
            {
              rotulo: 'Duração',
              valor: form.duracaoNoites ? `${form.duracaoNoites} ${Number(form.duracaoNoites) === 1 ? 'noite' : 'noites'}` : '',
              etapa: 1,
            },
            { rotulo: 'Modal', valor: MODAL_LABEL[form.modalTransporte] ?? '', etapa: 1 },
            {
              rotulo: 'Por pessoa',
              valor: Number.isFinite(valor) && form.valorPorPessoa ? formatCurrencyCents(valor) : '',
              etapa: 1,
            },
          ]}
        />
      </>
    )
  }

  const etapaVazia = !form.descricao.trim() && !form.itensIncluidos.trim()

  return (
    <Wizard
      w={w}
      variante="modal"
      formId="form-pacote"
      titulo={editando ? `Editar pacote: ${pacote.nome}` : 'Novo pacote'}
      conteudo={conteudo}
      pular={etapaVazia}
      rotuloFinal={editando ? 'Salvar pacote' : 'Cadastrar pacote'}
      rotuloEnviando="Salvando…"
      onCancelar={() => !w.enviando && onFechar()}
    />
  )
}

export default PacoteModal