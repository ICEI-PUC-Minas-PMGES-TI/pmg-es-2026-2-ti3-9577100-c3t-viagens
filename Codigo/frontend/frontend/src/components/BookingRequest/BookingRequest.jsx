import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Wizard from '../Wizard/Wizard'
import Campo from '../Wizard/Campo'
import Icone from '../Wizard/Icone'
import { Contador, Destaque, Linha, PainelSucesso } from '../Wizard/Pecas'
import { useWizard } from '../Wizard/useWizard'
import DestinoAutocomplete from './DestinoAutocomplete'
import { criarSolicitacaoReserva } from '../../services/reservas'
import { getClienteId } from '../../services/sessao'
import { formatDate } from '../../utils/format'
import { MAX_PASSAGEIROS, validarPassageiros } from '../../utils/solicitacao'
import './BookingRequest.css'

const MAX_OBSERVACOES = 500

const FORM_INICIAL = {
  destino: '',
  dataIda: '',
  dataVolta: '',
  numPassageiros: 1,
  observacoes: '',
}

const ETAPAS = [
  {
    rotulo: 'Destino',
    resumo: 'Para onde você vai',
    titulo: 'Para onde você quer ir?',
    descricao: 'Busque a cidade ou o lugar. Se não encontrar, vale o nome que você digitar.',
    campos: ['destino'],
    foco: 'destino',
  },
  {
    rotulo: 'Datas',
    resumo: 'Ida e volta',
    titulo: 'Quando você viaja?',
    descricao: 'A data de volta é opcional. Sem ela, montamos só a ida.',
    campos: ['dataIda', 'dataVolta'],
    foco: 'dataIda',
  },
  {
    rotulo: 'Viajantes',
    resumo: 'Passageiros e detalhes',
    titulo: 'Quem vai com você?',
    descricao: 'Conte quantas pessoas viajam e o que for importante para o roteiro.',
    campos: ['numPassageiros', 'observacoes'],
    foco: 'numPassageiros',
  },
]

function hoje() {
  return new Date().toISOString().slice(0, 10)
}

function validar(form) {
  const erros = {}

  if (!form.destino.trim()) {
    erros.destino = 'Informe o destino da viagem.'
  } else if (form.destino.trim().length > 120) {
    erros.destino = 'O destino deve ter no máximo 120 caracteres.'
  }

  if (!form.dataIda) {
    erros.dataIda = 'Informe a data de ida.'
  } else if (form.dataIda < hoje()) {
    erros.dataIda = 'A data de ida não pode ser anterior a hoje.'
  }

  if (form.dataVolta && form.dataIda && form.dataVolta <= form.dataIda) {
    erros.dataVolta = 'A data de volta deve ser posterior à data de ida.'
  }

  const erroPassageiros = validarPassageiros(form.numPassageiros)
  if (erroPassageiros) erros.numPassageiros = erroPassageiros

  if (form.observacoes.length > MAX_OBSERVACOES) {
    erros.observacoes = `As observações devem ter no máximo ${MAX_OBSERVACOES} caracteres.`
  }

  return erros
}

function descreverViagem(form) {
  const ida = form.dataIda ? formatDate(form.dataIda) : ''
  const volta = form.dataVolta ? formatDate(form.dataVolta) : ''
  const datas = ida && volta ? `${ida} a ${volta}` : ida ? `Ida em ${ida}` : ''
  return datas
}

/**
 * Solicitação de reserva (UC04) no fluxo em etapas: destino, datas e viajantes.
 * As regras de validação e o envio são os mesmos de antes; só mudou a apresentação.
 */
function BookingRequest() {
  const [form, setForm] = useState(FORM_INICIAL)
  const [protocolo, setProtocolo] = useState(null)
  const erros = useMemo(() => validar(form), [form])

  const enviar = async () => {
    const solicitacao = await criarSolicitacaoReserva({
      clienteId: getClienteId(),
      destino: form.destino.trim(),
      dataIda: form.dataIda,
      dataVolta: form.dataVolta || null,
      numPassageiros: Number(form.numPassageiros),
      observacoes: form.observacoes.trim() || null,
    })
    setProtocolo(solicitacao.id)
  }

  const w = useWizard({ etapas: ETAPAS, erros, onEnviar: enviar })

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
  }

  const alterarDestino = (valor) => {
    setForm((atual) => ({ ...atual, destino: valor }))
    w.alterou('destino')
  }

  const alterarPassageiros = (valor) => {
    setForm((atual) => ({ ...atual, numPassageiros: valor }))
    w.alterou('numPassageiros')
  }

  const novaSolicitacao = () => {
    setForm(FORM_INICIAL)
    setProtocolo(null)
    w.reiniciar()
  }

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <Campo
          id="destino"
          rotulo="Destino"
          icone="pin"
          controle="custom"
          erro={w.erroDe('destino')}
          valido={w.validoDe('destino', form.destino)}
        >
          <DestinoAutocomplete
            id="destino"
            placeholder="Ex.: Santiago, Paris, Machu Picchu"
            value={form.destino}
            onChange={alterarDestino}
            invalid={Boolean(w.erroDe('destino'))}
            describedBy={w.erroDe('destino') ? 'msg-destino' : undefined}
          />
        </Campo>
      )
    }

    if (etapa === 1) {
      return (
        <Linha>
          <Campo
            id="dataIda"
            rotulo="Data de ida"
            icone="calendar"
            type="date"
            min={hoje()}
            value={form.dataIda}
            onChange={alterarCampo('dataIda')}
            {...w.props('dataIda', form.dataIda)}
          />
          <Campo
            id="dataVolta"
            rotulo="Data de volta"
            icone="calendar"
            opcional
            type="date"
            min={form.dataIda || hoje()}
            value={form.dataVolta}
            onChange={alterarCampo('dataVolta')}
            {...w.props('dataVolta', form.dataVolta)}
          />
        </Linha>
      )
    }

    return (
      <>
        <Destaque
          icone="pin"
          titulo={form.destino.trim()}
          subtitulo={descreverViagem(form)}
          acao={
            <button type="button" className="wz-destaque__acao" onClick={() => w.irPara(0)} disabled={w.enviando}>
              Revisar
            </button>
          }
        />

        <Campo
          id="numPassageiros"
          rotulo="Passageiros"
          controle="custom"
          erro={w.erroDe('numPassageiros')}
          dica={`De 1 a ${MAX_PASSAGEIROS} pessoas.`}
        >
          <Contador
            id="numPassageiros"
            rotulo="Passageiros"
            valor={form.numPassageiros}
            max={MAX_PASSAGEIROS}
            onChange={alterarPassageiros}
            invalido={Boolean(w.erroDe('numPassageiros'))}
            descricao="msg-numPassageiros"
          />
        </Campo>

        <Campo
          id="observacoes"
          rotulo="Algo mais que devemos saber?"
          opcional
          controle="textarea"
          rows={4}
          maxLength={MAX_OBSERVACOES}
          placeholder="Ex.: prefiro voo direto e assentos juntos."
          value={form.observacoes}
          onChange={alterarCampo('observacoes')}
          contador={`${form.observacoes.length}/${MAX_OBSERVACOES}`}
          {...w.props('observacoes', '')}
        />
      </>
    )
  }

  const sucesso = (
    <PainelSucesso titulo="Recebemos seu pedido">
      <p>
        Sua solicitação foi registrada sob o número <strong>#{protocolo}</strong> e está com o status{' '}
        <strong>pendente</strong>. Um especialista da C3T entra em contato com as opções de roteiro.
      </p>
      <div className="wz-sucesso__acoes">
        <button type="button" className="btn btn--primary cliente__btn" onClick={novaSolicitacao}>
          Fazer nova solicitação
        </button>
        {getClienteId() && (
          <Link to="/area" className="btn btn--outline cliente__btn">
            <Icone nome="arrow" tamanho={16} /> Ver minhas solicitações
          </Link>
        )}
      </div>
    </PainelSucesso>
  )

  return (
    <section className="booking" id="reserva">
      <Wizard
        w={w}
        variante="lateral"
        formId="form-solicitacao-reserva"
        titulo="Sua viagem em 3 passos"
        descricao="Responda o essencial e nossa equipe prepara um roteiro com as melhores opções."
        conteudo={conteudo}
        sucesso={sucesso}
        rotuloFinal="Enviar solicitação"
        rotuloEnviando="Enviando…"
      />
    </section>
  )
}

export default BookingRequest