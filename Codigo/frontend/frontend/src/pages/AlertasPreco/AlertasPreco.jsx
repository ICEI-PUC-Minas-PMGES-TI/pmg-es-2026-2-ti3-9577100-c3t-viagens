import { useEffect, useMemo, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { EstadoVazio, TabelaEsqueleto } from '../../components/Cliente/Painel/Painel'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Destaque, Linha } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import { cancelarAlertaPreco, criarAlertaPreco, listarAlertasPreco } from '../../services/alertasPreco'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { diasAte } from '../../utils/data'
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

/** "Belo Horizonte" -> "BEL": código decorativo de 3 letras, só para dar clima de cartão de embarque. */
function codigoDoLugar(texto) {
  const limpo = String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
  return (limpo.slice(0, 3) || '---').padEnd(3, '-')
}

/** Quanto da validade já foi consumido (0 a 100), do dia da criação até o fim do dia de validade. */
function progressoDaValidade(alerta) {
  const inicio = new Date(alerta.criadoEm ?? Date.now()).getTime()
  const [ano, mes, dia] = String(alerta.validade).split('-').map(Number)
  const fim = new Date(ano, mes - 1, dia, 23, 59, 59).getTime()
  if (!Number.isFinite(inicio) || !Number.isFinite(fim) || fim <= inicio) return 100
  return Math.min(100, Math.max(0, Math.round(((Date.now() - inicio) / (fim - inicio)) * 100)))
}

function textoDaValidade(alerta) {
  if (!alerta.validade) return ''
  const dias = diasAte(alerta.validade)
  if (alerta.status !== 'ATIVO') return `Válido até ${formatDate(alerta.validade)}`
  if (dias < 0) return `Expirou em ${formatDate(alerta.validade)}`
  if (dias === 0) return 'Vale só até hoje'
  if (dias === 1) return 'Falta 1 dia'
  return `Faltam ${dias} dias · até ${formatDate(alerta.validade)}`
}

/** Alerta como uma etiqueta de bagagem: trecho, meta de preço e barra de validade. */
function EtiquetaAlerta({ alerta, indice, aoCancelar }) {
  const ativo = alerta.status === 'ATIVO'
  const atingido = alerta.status === 'ATINGIDO'
  const progresso = progressoDaValidade(alerta)
  const urgente = ativo && alerta.validade && diasAte(alerta.validade) <= 7

  return (
    <li className={`alt alt--${String(alerta.status ?? '').toLowerCase()}`} style={{ '--i': Math.min(indice, 8) }}>
      <span className="alt__hole" aria-hidden="true" />

      <header className="alt__top">
        <Badge tone={tomDoAlerta(alerta.status)}>
          {ativo && <i className="painel__pulse" aria-hidden="true" />}
          {ROTULO_ALERTA[alerta.status] ?? alerta.status}
        </Badge>
        <span className="alt__n">Alerta nº {alerta.id}</span>
      </header>

      <div className="alt__trecho" aria-label={`${alerta.origem} para ${alerta.destino}`}>
        <div className="alt__lugar">
          <strong aria-hidden="true">{codigoDoLugar(alerta.origem)}</strong>
          <span>{alerta.origem}</span>
        </div>
        <span className="alt__voo" aria-hidden="true">
          <i />
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
          </svg>
        </span>
        <div className="alt__lugar alt__lugar--fim">
          <strong aria-hidden="true">{codigoDoLugar(alerta.destino)}</strong>
          <span>{alerta.destino}</span>
        </div>
      </div>

      <div className="alt__meta">
        <small>{atingido ? 'Meta atingida' : 'Quero pagar até'}</small>
        <strong>{formatCurrencyCents(Number(alerta.valorMeta ?? 0))}</strong>
      </div>

      <div className="alt__validade">
        <div
          className={`alt__barra${urgente ? ' is-urgente' : ''}`}
          role="img"
          aria-label={`${progresso}% do prazo de validade já passou`}
        >
          <i style={{ width: `${progresso}%` }} />
        </div>
        <span>{textoDaValidade(alerta)}</span>
      </div>

      {podeCancelar(alerta) && (
        <button
          type="button"
          className="alertas__acao alt__cancelar"
          aria-label={`Cancelar alerta de ${alerta.origem} para ${alerta.destino}`}
          onClick={() => aoCancelar(alerta)}
        >
          Cancelar alerta
        </button>
      )}

      {atingido && (
        <span className="alt__fita" aria-hidden="true">
          Meta!
        </span>
      )}
    </li>
  )
}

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
        {carregando && alertas.length === 0 ? (
          <TabelaEsqueleto texto="Carregando seus alertas..." />
        ) : alertas.length === 0 ? (
          <EstadoVazio mensagem="Você ainda não criou nenhum alerta de preço. Use o formulário acima para criar o primeiro." />
        ) : (
          <ul className="alt-grid">
            {alertas.map((alerta, indice) => (
              <EtiquetaAlerta key={alerta.id} alerta={alerta} indice={indice} aoCancelar={abrirCancelamento} />
            ))}
          </ul>
        )}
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