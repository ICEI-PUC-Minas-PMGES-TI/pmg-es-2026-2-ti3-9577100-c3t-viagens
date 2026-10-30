import { useEffect, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { cancelarAlertaPreco, criarAlertaPreco, listarAlertasPreco } from '../../services/alertasPreco'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { formatCurrencyCents, formatDate } from '../../utils/format'
import { hoje } from '../../utils/viagem'
import {
  MAX_LOCAL,
  ROTULO_ALERTA,
  contarAtivos,
  formAlertaVazio,
  limiteDaValidade,
  montarAlerta,
  podeCancelar,
  tomDoAlerta,
  validarAlerta,
} from '../../utils/alertaPreco'
import './AlertasPreco.css'

const CAMPOS = ['origem', 'destino', 'valorMeta', 'validade']

const ID_DO_CAMPO = {
  origem: 'alerta-origem',
  destino: 'alerta-destino',
  valorMeta: 'alerta-valor',
  validade: 'alerta-validade',
}

function focarPrimeiroErro(erros) {
  const campo = CAMPOS.find((nome) => erros[nome])
  if (campo) document.getElementById(ID_DO_CAMPO[campo])?.focus()
}

function AlertasPreco() {
  const clienteId = getClienteId()
  const nome = getClienteNome()
  const [alertas, setAlertas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState(formAlertaVazio)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [cancelando, setCancelando] = useState(null)
  const [erroCancelar, setErroCancelar] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [confirmandoCriar, setConfirmandoCriar] = useState(false)

  async function carregar() {
    setCarregando(true)
    try {
      const dados = await listarAlertasPreco(clienteId)
      setAlertas(dados ?? [])
      setErro('')
    } catch (erroCarregar) {
      setErro(erroCarregar.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  function alterarCampo(campo) {
    return (event) => {
      const valor = event.target.value
      setForm((atual) => ({ ...atual, [campo]: valor }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
    }
  }

  async function criar(event) {
    event.preventDefault()
    setErroGeral('')
    setAviso('')

    const errosEncontrados = validarAlerta(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      focarPrimeiroErro(errosEncontrados)
      return
    }

    // Os dados são válidos: pede a confirmação antes de gravar.
    setConfirmandoCriar(true)
  }

  async function confirmarCriacao() {
    setConfirmandoCriar(false)
    setErroGeral('')
    setSalvando(true)
    try {
      const criado = await criarAlertaPreco(montarAlerta(form, clienteId))
      setForm(formAlertaVazio())
      setErros({})
      setAviso(`Alerta criado: ${criado.origem} para ${criado.destino}.`)
      await carregar()
    } catch (erroCriar) {
      if (CAMPOS.includes(erroCriar.campo)) {
        setErros({ [erroCriar.campo]: erroCriar.message })
      } else {
        setErroGeral(erroCriar.message)
      }
    } finally {
      setSalvando(false)
    }
  }

  function abrirCancelamento(alerta) {
    setCancelando(alerta)
    setErroCancelar('')
  }

  function fecharCancelamento() {
    if (confirmando) return
    setCancelando(null)
  }

  async function confirmarCancelamento() {
    setConfirmando(true)
    setErroCancelar('')
    try {
      await cancelarAlertaPreco(cancelando.id, clienteId)
      const referencia = `${cancelando.origem} para ${cancelando.destino}`
      setCancelando(null)
      setAviso(`Alerta cancelado: ${referencia}.`)
      await carregar()
    } catch (erroConfirmar) {
      setErroCancelar(erroConfirmar.status === 404 ? 'Alerta não encontrado.' : erroConfirmar.message)
    } finally {
      setConfirmando(false)
    }
  }

  const COLUNAS = [
    { key: 'trecho', label: 'Trecho', render: (row) => `${row.origem} → ${row.destino}` },
    { key: 'valorMeta', label: 'Valor desejado', align: 'right', render: (row) => formatCurrencyCents(Number(row.valorMeta ?? 0)) },
    { key: 'validade', label: 'Válido até', render: (row) => formatDate(row.validade) },
    {
      key: 'status',
      label: 'Situação',
      render: (row) => <Badge tone={tomDoAlerta(row.status)}>{ROTULO_ALERTA[row.status] ?? row.status}</Badge>,
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) =>
        podeCancelar(row) ? (
          <button
            type="button"
            className="alertas__acao"
            aria-label={`Cancelar alerta de ${row.origem} para ${row.destino}`}
            onClick={() => abrirCancelamento(row)}
          >
            Cancelar
          </button>
        ) : (
          '—'
        ),
    },
  ]

  return (
    <ClienteLayout
      nome={nome}
      activeKey="alertas"
      eyebrow="Área do cliente"
      title="Alertas de preço"
      subtitle="Diga quanto você quer pagar por um trecho e a validade do alerta."
    >
      <p className="alertas__nota" role="note">
        O monitoramento automático de tarifas ainda não está ativo. Por enquanto o alerta fica registrado para a
        agência, e você não será avisado automaticamente quando uma tarifa atingir o valor desejado.
      </p>

      {erro && (
        <p className="alertas__erro" role="alert">
          Não foi possível carregar os seus alertas: {erro}
        </p>
      )}
      {aviso && <SuccessModal title="Alerta de preço" message={aviso} onClose={() => setAviso('')} />}

      <ChartCard title="Novo alerta" subtitle="O alerta pode valer por até 365 dias.">
        <form className="alertas__form" onSubmit={criar} noValidate>
          <div className="alertas__campo">
            <label htmlFor="alerta-origem">Origem</label>
            <input
              id="alerta-origem"
              type="text"
              maxLength={MAX_LOCAL}
              autoComplete="off"
              placeholder="Ex.: Belo Horizonte"
              value={form.origem}
              onChange={alterarCampo('origem')}
              aria-invalid={Boolean(erros.origem)}
              aria-describedby={erros.origem ? 'alerta-erro-origem' : undefined}
            />
            {erros.origem && (
              <span className="alertas__erro-campo" id="alerta-erro-origem">
                {erros.origem}
              </span>
            )}
          </div>

          <div className="alertas__campo">
            <label htmlFor="alerta-destino">Destino</label>
            <input
              id="alerta-destino"
              type="text"
              maxLength={MAX_LOCAL}
              autoComplete="off"
              placeholder="Ex.: Lisboa"
              value={form.destino}
              onChange={alterarCampo('destino')}
              aria-invalid={Boolean(erros.destino)}
              aria-describedby={erros.destino ? 'alerta-erro-destino' : undefined}
            />
            {erros.destino && (
              <span className="alertas__erro-campo" id="alerta-erro-destino">
                {erros.destino}
              </span>
            )}
          </div>

          <div className="alertas__campo">
            <label htmlFor="alerta-valor">Valor desejado (R$)</label>
            <input
              id="alerta-valor"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={form.valorMeta}
              onChange={alterarCampo('valorMeta')}
              aria-invalid={Boolean(erros.valorMeta)}
              aria-describedby={erros.valorMeta ? 'alerta-erro-valor' : undefined}
            />
            {erros.valorMeta && (
              <span className="alertas__erro-campo" id="alerta-erro-valor">
                {erros.valorMeta}
              </span>
            )}
          </div>

          <div className="alertas__campo">
            <label htmlFor="alerta-validade">Válido até</label>
            <input
              id="alerta-validade"
              type="date"
              min={hoje()}
              max={limiteDaValidade()}
              value={form.validade}
              onChange={alterarCampo('validade')}
              aria-invalid={Boolean(erros.validade)}
              aria-describedby={erros.validade ? 'alerta-erro-validade' : undefined}
            />
            {erros.validade && (
              <span className="alertas__erro-campo" id="alerta-erro-validade">
                {erros.validade}
              </span>
            )}
          </div>

          {erroGeral && (
            <p className="alertas__erro alertas__campo--largo" role="alert">
              {erroGeral}
            </p>
          )}

          <div className="alertas__acoes alertas__campo--largo">
            <button type="submit" className="btn btn--primary" disabled={salvando}>
              {salvando ? 'Criando...' : 'Criar alerta'}
            </button>
          </div>
        </form>
      </ChartCard>

      <ChartCard title="Meus alertas" subtitle={`${contarAtivos(alertas)} ativo(s) de ${alertas.length}`}>
        <DataTable
          columns={COLUNAS}
          rows={alertas}
          emptyMessage={carregando ? 'Carregando...' : 'Você ainda não criou nenhum alerta de preço.'}
        />
      </ChartCard>

      {confirmandoCriar && (
        <ConfirmModal
          title="Criar alerta de preço"
          confirmLabel="Criar alerta"
          onConfirm={confirmarCriacao}
          onCancel={() => setConfirmandoCriar(false)}
          message={
            <>
              Deseja criar o alerta de preço para <strong>{form.origem.trim()}</strong> →{' '}
              <strong>{form.destino.trim()}</strong>?
            </>
          }
        />
      )}

      {cancelando && (
        <Modal
          title="Cancelar alerta"
          onClose={fecharCancelamento}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharCancelamento} disabled={confirmando}>
                Manter alerta
              </button>
              <button type="button" className="btn btn--primary" onClick={confirmarCancelamento} disabled={confirmando}>
                {confirmando ? 'Cancelando...' : 'Cancelar alerta'}
              </button>
            </>
          }
        >
          <p className="alertas__confirmacao">
            Deseja cancelar o alerta de <strong>{cancelando.origem}</strong> para <strong>{cancelando.destino}</strong>?
            Essa ação não pode ser desfeita.
          </p>
          {erroCancelar && (
            <p className="alertas__erro" role="alert">
              {erroCancelar}
            </p>
          )}
        </Modal>
      )}
    </ClienteLayout>
  )
}

export default AlertasPreco