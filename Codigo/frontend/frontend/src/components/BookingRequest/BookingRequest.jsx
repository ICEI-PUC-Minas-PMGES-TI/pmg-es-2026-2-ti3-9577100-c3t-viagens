import { useState } from 'react'
import { Link } from 'react-router-dom'
import { criarSolicitacaoReserva } from '../../services/reservas'
import { getClienteId } from '../../services/sessao'
import './BookingRequest.css'

const MAX_OBSERVACOES = 500
const MAX_PASSAGEIROS = 30

const FORM_INICIAL = {
  destino: '',
  dataIda: '',
  dataVolta: '',
  numPassageiros: 1,
  observacoes: '',
}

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

  const passageiros = Number(form.numPassageiros)
  if (!passageiros || passageiros < 1) {
    erros.numPassageiros = 'A viagem deve ter pelo menos 1 passageiro.'
  } else if (passageiros > MAX_PASSAGEIROS) {
    erros.numPassageiros = `Para grupos acima de ${MAX_PASSAGEIROS} passageiros, fale com um especialista.`
  }

  if (form.observacoes.length > MAX_OBSERVACOES) {
    erros.observacoes = `As observações devem ter no máximo ${MAX_OBSERVACOES} caracteres.`
  }

  return erros
}

function BookingRequest() {
  const [form, setForm] = useState(FORM_INICIAL)
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [protocolo, setProtocolo] = useState(null)
  const [erroEnvio, setErroEnvio] = useState('')

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  const ajustarPassageiros = (delta) => () => {
    setForm((atual) => ({
      ...atual,
      numPassageiros: Math.min(MAX_PASSAGEIROS, Math.max(1, Number(atual.numPassageiros || 1) + delta)),
    }))
    setErros((atual) => ({ ...atual, numPassageiros: undefined }))
  }

  const enviar = async (event) => {
    event.preventDefault()
    setErroEnvio('')

    const errosEncontrados = validar(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    setEnviando(true)
    try {
      const solicitacao = await criarSolicitacaoReserva({
        clienteId: getClienteId(),
        destino: form.destino.trim(),
        dataIda: form.dataIda,
        dataVolta: form.dataVolta || null,
        numPassageiros: Number(form.numPassageiros),
        observacoes: form.observacoes.trim() || null,
      })

      setProtocolo(solicitacao.id)
      setForm(FORM_INICIAL)
      setErros({})
    } catch (erro) {
      if (erro.campo) {
        setErros({ [erro.campo]: erro.message })
      } else {
        setErroEnvio(erro.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  if (protocolo) {
    return (
      <section className="booking" id="reserva">
        <div className="container">
          <div className="booking__done">
            <span className="booking__eyebrow">Solicitação enviada</span>
            <h2>Recebemos seu pedido</h2>
            <p>
              Sua solicitação foi registrada sob o número <strong>#{protocolo}</strong> e está com o
              status <strong>pendente</strong>. Um especialista da C3T entra em contato com as
              opções de roteiro.
            </p>
            <div className="booking__done-actions">
              <button type="button" className="btn btn--primary" onClick={() => setProtocolo(null)}>
                Fazer nova solicitação
              </button>
              {getClienteId() && (
                <Link to="/area" className="btn btn--outline">
                  Ver minhas solicitações
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="booking" id="reserva">
      <div className="container">
        <div className="booking__head">
          <span className="booking__eyebrow">Solicitação de reserva</span>
          <h2>Monte sua cotação</h2>
          <p>
            Preencha os campos abaixo e nossa equipe prepara um roteiro com as melhores opções para
            as suas datas.
          </p>
        </div>

        <form className="booking__form" onSubmit={enviar} noValidate>
          <div className="booking__field booking__field--wide">
            <label htmlFor="destino">Destino</label>
            <input
              id="destino"
              type="text"
              maxLength={120}
              placeholder="Ex.: Santiago - SCL"
              value={form.destino}
              onChange={alterarCampo('destino')}
              aria-invalid={Boolean(erros.destino)}
              aria-describedby={erros.destino ? 'erro-destino' : undefined}
            />
            {erros.destino && (
              <span className="booking__error" id="erro-destino">
                {erros.destino}
              </span>
            )}
          </div>

          <div className="booking__field">
            <label htmlFor="dataIda">Data de ida</label>
            <input
              id="dataIda"
              type="date"
              min={hoje()}
              value={form.dataIda}
              onChange={alterarCampo('dataIda')}
              aria-invalid={Boolean(erros.dataIda)}
              aria-describedby={erros.dataIda ? 'erro-dataIda' : undefined}
            />
            {erros.dataIda && (
              <span className="booking__error" id="erro-dataIda">
                {erros.dataIda}
              </span>
            )}
          </div>

          <div className="booking__field">
            <label htmlFor="dataVolta">
              Data de volta <span className="booking__optional">(opcional)</span>
            </label>
            <input
              id="dataVolta"
              type="date"
              min={form.dataIda || hoje()}
              value={form.dataVolta}
              onChange={alterarCampo('dataVolta')}
              aria-invalid={Boolean(erros.dataVolta)}
              aria-describedby={erros.dataVolta ? 'erro-dataVolta' : undefined}
            />
            {erros.dataVolta && (
              <span className="booking__error" id="erro-dataVolta">
                {erros.dataVolta}
              </span>
            )}
          </div>

          <div className="booking__field">
            <label htmlFor="numPassageiros">Passageiros</label>
            <div className="booking__stepper">
              <button
                type="button"
                onClick={ajustarPassageiros(-1)}
                aria-label="Remover um passageiro"
                disabled={Number(form.numPassageiros) <= 1}
              >
                &minus;
              </button>
              <input
                id="numPassageiros"
                type="number"
                min={1}
                max={MAX_PASSAGEIROS}
                value={form.numPassageiros}
                onChange={alterarCampo('numPassageiros')}
                aria-invalid={Boolean(erros.numPassageiros)}
                aria-describedby={erros.numPassageiros ? 'erro-numPassageiros' : undefined}
              />
              <button
                type="button"
                onClick={ajustarPassageiros(1)}
                aria-label="Adicionar um passageiro"
                disabled={Number(form.numPassageiros) >= MAX_PASSAGEIROS}
              >
                +
              </button>
            </div>
            {erros.numPassageiros && (
              <span className="booking__error" id="erro-numPassageiros">
                {erros.numPassageiros}
              </span>
            )}
          </div>

          <div className="booking__field booking__field--wide">
            <label htmlFor="observacoes">
              Observações <span className="booking__optional">(opcional)</span>
            </label>
            <textarea
              id="observacoes"
              rows={4}
              maxLength={MAX_OBSERVACOES}
              placeholder="Ex.: prefiro voo direto e assentos juntos."
              value={form.observacoes}
              onChange={alterarCampo('observacoes')}
              aria-invalid={Boolean(erros.observacoes)}
              aria-describedby={erros.observacoes ? 'erro-observacoes' : undefined}
            />
            <span className="booking__count">
              {form.observacoes.length}/{MAX_OBSERVACOES}
            </span>
            {erros.observacoes && (
              <span className="booking__error" id="erro-observacoes">
                {erros.observacoes}
              </span>
            )}
          </div>

          <div className="booking__actions">
            <button type="submit" className="btn btn--primary" disabled={enviando}>
              {enviando ? 'Enviando...' : 'Enviar solicitação'}
            </button>
            {erroEnvio && (
              <span className="booking__error booking__error--form" role="alert">
                {erroEnvio}
              </span>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}

export default BookingRequest