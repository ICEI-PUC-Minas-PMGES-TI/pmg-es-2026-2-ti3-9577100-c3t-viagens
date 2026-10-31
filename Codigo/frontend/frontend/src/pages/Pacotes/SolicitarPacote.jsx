import { useMemo, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Contador, Destaque, Nota } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import { solicitarPacote } from '../../services/pacotes'
import { formatCurrencyCents, formatDate } from '../../utils/format'
import { MAX_PASSAGEIROS } from '../../utils/solicitacao'
import {
  calcularVolta,
  descreverJanela,
  menorDataDeIda,
  validarSolicitacaoPacote,
  valorEstimado,
} from '../../utils/pacote'

const MAX_OBSERVACOES = 500

const ETAPAS = [
  {
    rotulo: 'Data',
    resumo: 'Quando você sai',
    titulo: 'Quando você quer partir?',
    descricao: 'Escolha a data de ida. A volta é calculada pela duração do pacote.',
    campos: ['dataIda'],
    foco: 'pacote-dataIda',
  },
  {
    rotulo: 'Viajantes',
    resumo: 'Passageiros e detalhes',
    titulo: 'Quem vai com você?',
    descricao: 'Informe quantas pessoas viajam e o que for importante para a equipe.',
    campos: ['numPassageiros', 'observacoes'],
    foco: 'pacote-numPassageiros',
  },
]

/**
 * Solicitação de um pacote pronto, em etapas, dentro do modal da área do cliente.
 * Quando o pedido é aceito chama `onEnviado`; se o pacote saiu do ar, `onIndisponivel`.
 */
function SolicitarPacote({ pacote, clienteId, onFechar, onEnviado, onIndisponivel }) {
  const [form, setForm] = useState(() => ({
    dataIda: menorDataDeIda(pacote),
    numPassageiros: 1,
    observacoes: '',
  }))

  const erros = useMemo(() => validarSolicitacaoPacote(form, pacote), [form, pacote])
  const resumo = useMemo(
    () => ({
      volta: calcularVolta(form.dataIda, pacote.duracaoNoites),
      total: valorEstimado(pacote, form.numPassageiros),
    }),
    [form.dataIda, form.numPassageiros, pacote],
  )

  async function enviar() {
    try {
      const criada = await solicitarPacote(pacote.id, {
        clienteId,
        dataIda: form.dataIda,
        numPassageiros: Number(form.numPassageiros),
        observacoes: form.observacoes.trim() || null,
      })
      onEnviado(criada)
    } catch (erro) {
      // Pacote tirado do ar ou excluído enquanto o cliente preenchia: fecha o pedido e atualiza a lista.
      if (erro.status === 404 || erro.campo === 'pacote') {
        onIndisponivel(erro.message)
        return false
      }
      throw erro
    }
    return true
  }

  const w = useWizard({ etapas: ETAPAS, erros, onEnviar: enviar, idDe: (campo) => `pacote-${campo}` })

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
  }

  const conteudo = (etapa) => {
    const noites = `${pacote.duracaoNoites} ${pacote.duracaoNoites === 1 ? 'noite' : 'noites'}`

    if (etapa === 0) {
      return (
        <>
          <Destaque
            icone="tag"
            titulo={pacote.nome}
            subtitulo={`${pacote.destino} · ${noites} · ${formatCurrencyCents(pacote.valorPorPessoa)} por pessoa`}
          />
          <Campo
            id="pacote-dataIda"
            rotulo="Data de ida"
            icone="calendar"
            type="date"
            min={menorDataDeIda(pacote)}
            max={pacote.disponivelAte ?? undefined}
            dica={descreverJanela(pacote) ? `${descreverJanela(pacote)}.` : undefined}
            value={form.dataIda}
            onChange={alterarCampo('dataIda')}
            {...w.props('dataIda', form.dataIda)}
          />
        </>
      )
    }

    return (
      <>
        <Campo
          id="pacote-numPassageiros"
          rotulo="Passageiros"
          controle="custom"
          erro={w.erroDe('numPassageiros')}
          dica={`De 1 a ${MAX_PASSAGEIROS} pessoas.`}
        >
          <Contador
            id="pacote-numPassageiros"
            rotulo="Passageiros"
            valor={form.numPassageiros}
            max={MAX_PASSAGEIROS}
            onChange={(valor) => {
              setForm((atual) => ({ ...atual, numPassageiros: valor }))
              w.alterou('numPassageiros')
            }}
            invalido={Boolean(w.erroDe('numPassageiros'))}
            descricao="msg-pacote-numPassageiros"
          />
        </Campo>

        <Campo
          id="pacote-observacoes"
          rotulo="Observações"
          opcional
          controle="textarea"
          rows={3}
          maxLength={MAX_OBSERVACOES}
          placeholder="Ex.: viajamos com uma criança, preferimos quarto com vista"
          value={form.observacoes}
          onChange={alterarCampo('observacoes')}
          contador={`${form.observacoes.length}/${MAX_OBSERVACOES}`}
          {...w.props('observacoes', '')}
        />

        <Nota>
          Volta prevista: <strong>{resumo.volta ? formatDate(resumo.volta) : '—'}</strong>. Valor estimado:{' '}
          <strong>{resumo.total != null ? formatCurrencyCents(resumo.total) : '—'}</strong>. O valor é uma estimativa:
          a equipe confirma disponibilidade e valor final antes de fechar a reserva.
        </Nota>
      </>
    )
  }

  return (
    <Wizard
      w={w}
      variante="modal"
      formId="form-solicitar-pacote"
      titulo={`Solicitar: ${pacote.nome}`}
      conteudo={conteudo}
      rotuloFinal="Enviar solicitação"
      rotuloEnviando="Enviando…"
      onCancelar={() => !w.enviando && onFechar()}
    />
  )
}

export default SolicitarPacote