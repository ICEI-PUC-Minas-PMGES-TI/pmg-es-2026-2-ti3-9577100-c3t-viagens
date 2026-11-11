import { useEffect, useMemo, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Destaque, Linha } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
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

const ETAPAS = [
  {
    rotulo: 'Trecho',
    resumo: 'Origem e destino',
    titulo: 'Qual trecho você quer acompanhar?',
    descricao: 'Informe de onde você sai e para onde quer ir.',
    campos: ['origem', 'destino'],
    foco: 'origem',
  },
  {
    rotulo: 'Meta',
    resumo: 'Valor e validade',
    titulo: 'Quanto você quer pagar?',
    descricao: 'Defina o valor desejado e por quanto tempo o alerta deve valer.',
    campos: ['valorMeta', 'validade'],
    foco: 'valorMeta',
  },
]

function AlertasPreco() {
  const clienteId = getClienteId()
  const nome = getClienteNome()
  const [alertas, setAlertas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState(formAlertaVazio)
  const [aviso, setAviso] = useState('')
  const [cancelando, setCancelando] = useState(null)
  const [erroCancelar, setErroCancelar] = useState('')
  const [confirmando, setConfirmando] = useState(false)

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

  const erros = useMemo(() => validarAlerta(form), [form])

  async function criarAlerta() {
    const criado = await criarAlertaPreco(montarAlerta(form, clienteId))
    setForm(formAlertaVazio())
    setAviso(`Alerta criado: ${criado.origem} para ${criado.destino}.`)
    w.reiniciar()
    await carregar()
    // O fluxo recomeça para o próximo alerta, em vez de ficar como "concluído".
    return false
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: criarAlerta,
    idDe: (campo) => `alerta-${campo}`,
  })

  function alterarCampo(campo) {
    return (event) => {
      const valor = event.target.value
      setForm((atual) => ({ ...atual, [campo]: valor }))
      w.alterou(campo)
    }
  }

  function conteudoEtapa(etapa) {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="alerta-origem"
            rotulo="Origem"
            icone="pin"
            type="text"
            maxLength={MAX_LOCAL}
            autoComplete="off"
            placeholder="Ex.: Belo Horizonte"
            value={form.origem}
            onChange={alterarCampo('origem')}
            {...w.props('origem', form.origem)}
          />
          <Campo
            id="alerta-destino"
            rotulo="Destino"
            icone="send"
            type="text"
            maxLength={MAX_LOCAL}
            autoComplete="off"
            placeholder="Ex.: Lisboa"
            value={form.destino}
            onChange={alterarCampo('destino')}
            {...w.props('destino', form.destino)}
          />
        </>
      )
    }

    return (
      <>
        <Destaque
          icone="send"
          titulo={`${form.origem.trim()} → ${form.destino.trim()}`}
          subtitulo="Trecho do alerta"
          acao={
            <button type="button" className="wz-destaque__acao" onClick={() => w.irPara(0)} disabled={w.enviando}>
              Revisar
            </button>
          }
        />
        <Linha>
          <Campo
            id="alerta-valorMeta"
            rotulo="Valor desejado (R$)"
            icone="money"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={form.valorMeta}
            onChange={alterarCampo('valorMeta')}
            {...w.props('valorMeta', form.valorMeta)}
          />
          <Campo
            id="alerta-validade"
            rotulo="Válido até"
            icone="calendar"
            type="date"
            min={hoje()}
            max={limiteDaValidade()}
            dica="Até 365 dias a partir de hoje."
            value={form.validade}
            onChange={alterarCampo('validade')}
            {...w.props('validade', form.validade)}
          />
        </Linha>
      </>
    )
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

      <Wizard
        w={w}
        variante="lateral"
        formId="form-novo-alerta"
        titulo="Novo alerta de preço"
        descricao="Diga quanto você quer pagar por um trecho e a validade do alerta."
        conteudo={conteudoEtapa}
        rotuloFinal="Criar alerta"
        rotuloEnviando="Criando…"
      />

      <ChartCard title="Meus alertas" subtitle={`${contarAtivos(alertas)} ativo(s) de ${alertas.length}`}>
        <DataTable
          columns={COLUNAS}
          rows={alertas}
          emptyMessage={carregando ? 'Carregando...' : 'Você ainda não criou nenhum alerta de preço.'}
        />
      </ChartCard>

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