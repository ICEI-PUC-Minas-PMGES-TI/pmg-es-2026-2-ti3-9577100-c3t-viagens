import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import AreaLineChart from '../../components/Admin/charts/AreaLineChart'
import BarChart from '../../components/Admin/charts/BarChart'
import RankingBars from '../../components/Admin/charts/RankingBars'
import DonutChart from '../../components/Admin/charts/DonutChart'
import FunnelChart from '../../components/Admin/charts/FunnelChart'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import { buscarResumoDashboard } from '../../services/dashboard'
import { atualizarStatusSolicitacao } from '../../services/reservas'
import {
  KPIS_EXEMPLO,
  FATURAMENTO_MENSAL_EXEMPLO,
  FORNECEDORES_MAIS_UTILIZADOS_EXEMPLO,
  VENDAS_POR_ATENDENTE_EXEMPLO,
  COMPARATIVO_ANO_A_ANO_EXEMPLO,
  DISTRIBUICAO_PRODUTO_EXEMPLO,
  FORMAS_PAGAMENTO_EXEMPLO,
  ORIGEM_CLIENTES_EXEMPLO,
  RESERVAS_PAGAMENTO_PENDENTE_EXEMPLO,
} from '../../data/adminDashboardSample'
import { formatCurrencyCents, formatDateShort } from '../../utils/format'
import './AdminDashboard.css'

const PERIODOS = [
  { key: 'trimestre', label: '3 meses', months: 3 },
  { key: 'semestre', label: '6 meses', months: 6 },
  { key: 'ano', label: 'Este ano', months: 12 },
]

const SITUACAO_LABEL = { atrasada: 'Atrasada', a_vencer: 'A vencer' }

/** >=5 dias em aberto é urgente, 2-4 é moderado, o resto é tranquilo. */
function urgenciaPorDiasEmAberto(dias) {
  if (dias >= 5) return 'alta'
  if (dias >= 2) return 'media'
  return 'baixa'
}

const STATUS_LABEL = {
  PENDENTE: 'Pendente',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

/** Colunas da lista de cotações; as ações dependem de estado da página, por isso é uma função. */
function criarColunasCotacoes({ atualizandoId, aoAlterarStatus, aoPedirCancelamento }) {
  return [
    ...COTACOES_COLUNAS_BASE,
    {
      key: 'status',
      label: 'Situação',
      render: (row) => <Badge tone={row.status.toLowerCase()}>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => {
        const ocupado = atualizandoId === row.id
        return (
          <div className="admin-dashboard__row-actions">
            {row.status !== 'EM_ANALISE' && (
              <button
                type="button"
                className="admin-dashboard__action"
                disabled={ocupado}
                onClick={() => aoAlterarStatus(row, 'EM_ANALISE')}
              >
                Em análise
              </button>
            )}
            <button
              type="button"
              className="admin-dashboard__action admin-dashboard__action--success"
              disabled={ocupado}
              onClick={() => aoAlterarStatus(row, 'CONFIRMADA')}
            >
              Confirmar
            </button>
            <button
              type="button"
              className="admin-dashboard__action admin-dashboard__action--danger"
              disabled={ocupado}
              onClick={() => aoPedirCancelamento(row)}
            >
              Cancelar
            </button>
          </div>
        )
      },
    },
  ]
}

const COTACOES_COLUNAS_BASE = [
  { key: 'cliente', label: 'Cliente' },
  { key: 'destino', label: 'Destino' },
  { key: 'dataIda', label: 'Ida', render: (row) => formatDateShort(row.dataIda) },
  {
    key: 'diasEmAberto',
    label: 'Em aberto',
    align: 'right',
    render: (row) => (
      <Badge tone={urgenciaPorDiasEmAberto(row.diasEmAberto)}>
        {row.diasEmAberto === 0 ? 'hoje' : row.diasEmAberto === 1 ? 'há 1 dia' : `há ${row.diasEmAberto} dias`}
      </Badge>
    ),
  },
]

const PAGAMENTOS_COLUNAS = [
  { key: 'cliente', label: 'Cliente' },
  { key: 'destino', label: 'Destino' },
  { key: 'valor', label: 'Valor', align: 'right', render: (row) => formatCurrencyCents(row.valor) },
  { key: 'vencimento', label: 'Vencimento' },
  {
    key: 'situacao',
    label: 'Situação',
    align: 'right',
    render: (row) => <Badge tone={row.situacao}>{SITUACAO_LABEL[row.situacao]}</Badge>,
  },
]

const VIAGENS_COLUNAS = [
  { key: 'cliente', label: 'Cliente' },
  { key: 'destino', label: 'Destino' },
  { key: 'dataIda', label: 'Embarque', render: (row) => formatDateShort(row.dataIda) },
  { key: 'diasRestantes', label: 'Faltam', align: 'right', render: (row) => `${row.diasRestantes} dias` },
]

const INATIVOS_COLUNAS = [
  { key: 'cliente', label: 'Cliente' },
  {
    key: 'diasSemAtividade',
    label: 'Inativo há',
    align: 'right',
    render: (row) => `${Math.round((row.diasSemAtividade ?? 0) / 30)} meses`,
  },
  { key: 'totalSolicitacoes', label: 'Solicitações anteriores', align: 'right' },
]

/**
 * Dashboard principal do painel administrativo.
 *
 * KPIs e gráficos de reservas/novos clientes/destinos/funil/listas vêm do
 * banco via GET /api/dashboard/resumo (ver src/services/dashboard.js e
 * DashboardService no backend). Os widgets marcados com a etiqueta "dado de
 * exemplo" dependem de módulos que ainda não existem no backend (Financeiro,
 * Fornecedores, Atendentes) — ver src/data/adminDashboardSample.js.
 */
function AdminDashboard() {
  const [periodoKey, setPeriodoKey] = useState('semestre')
  const [janelaViagens, setJanelaViagens] = useState(30)
  const [resumo, setResumo] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)

  // Mudança de status de uma solicitação (tarefa do admin)
  const [atualizandoId, setAtualizandoId] = useState(null)
  const [aviso, setAviso] = useState('')
  const [erroStatus, setErroStatus] = useState('')
  const [cancelando, setCancelando] = useState(null)

  const periodo = PERIODOS.find((p) => p.key === periodoKey)

  useEffect(() => {
    let ativo = true
    setCarregando(true)

    async function carregar() {
      try {
        const dados = await buscarResumoDashboard(periodo.months)
        if (ativo) {
          setResumo(dados)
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
  }, [periodo, recarga])

  // O aviso de sucesso some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!aviso) return undefined
    const timer = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(timer)
  }, [aviso])

  async function alterarStatus(cotacao, novoStatus) {
    setAtualizandoId(cotacao.id)
    setErroStatus('')
    try {
      await atualizarStatusSolicitacao(cotacao.id, novoStatus)
      setAviso(`Solicitação #${cotacao.id} marcada como "${STATUS_LABEL[novoStatus]}". O cliente já vê a mudança na área dele.`)
      setCancelando(null)
      // Recarrega o resumo: a lista, o funil e a taxa de conversão dependem do status.
      setRecarga((n) => n + 1)
    } catch (erroAlterar) {
      setErroStatus(erroAlterar.message)
    } finally {
      setAtualizandoId(null)
    }
  }

  const colunasCotacoes = useMemo(
    () =>
      criarColunasCotacoes({
        atualizandoId,
        aoAlterarStatus: alterarStatus,
        aoPedirCancelamento: (cotacao) => {
          setErroStatus('')
          setCancelando(cotacao)
        },
      }),
    [atualizandoId],
  )

  const proximasViagens = useMemo(
    () => (resumo?.proximasViagens ?? []).filter((viagem) => viagem.diasRestantes <= janelaViagens),
    [resumo, janelaViagens],
  )

  const kpisReais = resumo?.kpis
  const variacaoReservas =
    kpisReais && kpisReais.reservasPeriodoAnterior > 0
      ? ((kpisReais.reservasNoPeriodo - kpisReais.reservasPeriodoAnterior) / kpisReais.reservasPeriodoAnterior) * 100
      : null

  const destinos = resumo?.destinosMaisVendidos ?? []
  const destinosRanking = destinos.map((d) => ({ label: d.rotulo, value: d.valor }))

  // O backend devolve series/rankings como { rotulo, valor }; os gráficos esperam { label, value }.
  const paraSerie = (pontos) => (pontos ?? []).map((p) => ({ label: p.rotulo, value: p.valor }))
  const reservasPorMes = paraSerie(resumo?.reservasPorMes)
  const novosClientesPorMes = paraSerie(resumo?.novosClientesPorMes)

  const funil = resumo?.funilVendas
  const funilEstagios = funil
    ? [
        { label: 'Cotações recebidas', value: funil.cotacoesRecebidas },
        { label: 'Em atendimento', value: funil.emAtendimento },
        { label: 'Reservas fechadas', value: funil.reservasFechadas },
      ]
    : []

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Visão geral"
      subtitle="Acompanhe a operação comercial e financeira da C3T Viagens em um só lugar."
      actions={
        <div className="admin-toggle" role="group" aria-label="Período dos gráficos temporais">
          {PERIODOS.map((p) => (
            <button key={p.key} type="button" className={p.key === periodoKey ? 'is-active' : ''} onClick={() => setPeriodoKey(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar os dados do banco: {erro}</p>}
      {erroStatus && !cancelando && (
        <p className="admin-dashboard__error" role="alert">
          Não foi possível alterar o status: {erroStatus}
        </p>
      )}
      {aviso && (
        <p className="admin-dashboard__notice" role="status">
          {aviso}
        </p>
      )}

      <section className="admin-dashboard__kpis">
        <KpiCard {...KPIS_EXEMPLO[0]} sample />
        <KpiCard
          label="Reservas no período"
          value={kpisReais?.reservasNoPeriodo ?? 0}
          format="number"
          variation={variacaoReservas}
          comparativo={`vs. mês anterior (${kpisReais?.reservasPeriodoAnterior ?? 0} reservas)`}
        />
        <KpiCard {...KPIS_EXEMPLO[1]} sample />
        <KpiCard
          label="Taxa de conversão"
          value={kpisReais?.taxaConversaoPercentual ?? 0}
          format="percent"
          variation={null}
          comparativo="cotações → reservas fechadas (todas as solicitações)"
        />
        <KpiCard {...KPIS_EXEMPLO[2]} sample />
        <KpiCard {...KPIS_EXEMPLO[3]} sample />
      </section>

      <section className="admin-dashboard__section">
        <div className="admin-dashboard__section-head">
          <h2>Temporais</h2>
          <p>Sazonalidade do negócio ao longo do tempo — alta temporada em dez–fev e julho.</p>
        </div>
        <div className="admin-dashboard__grid admin-dashboard__grid--3">
          <ChartCard title="Faturamento" subtitle={`Últimos ${periodo.months} meses`} sample>
            <AreaLineChart data={FATURAMENTO_MENSAL_EXEMPLO.slice(-periodo.months)} color="var(--chart-1)" valueType="currency" />
          </ChartCard>
          <ChartCard title="Volume de reservas" subtitle={`Últimos ${periodo.months} meses`}>
            <AreaLineChart data={reservasPorMes} color="var(--chart-3)" valueType="number" />
          </ChartCard>
          <ChartCard title="Novos clientes cadastrados" subtitle={`Últimos ${periodo.months} meses`}>
            <AreaLineChart data={novosClientesPorMes} color="var(--chart-4)" valueType="number" />
          </ChartCard>
        </div>
      </section>

      <section className="admin-dashboard__section">
        <div className="admin-dashboard__section-head">
          <h2>Comparativos</h2>
          <p>Rankings do período e evolução ano a ano.</p>
        </div>
        <div className="admin-dashboard__grid admin-dashboard__grid--2">
          <ChartCard title="Destinos mais vendidos" subtitle="Nº de reservas no período">
            {destinosRanking.length > 0 ? (
              <RankingBars data={destinosRanking} color="var(--chart-1)" />
            ) : (
              <p className="admin-dashboard__empty">
                {carregando ? 'Carregando...' : 'Ainda não há solicitações suficientes para montar este ranking.'}
              </p>
            )}
          </ChartCard>
          <ChartCard title="Fornecedores mais utilizados" subtitle="Nº de reservas no período" sample>
            <RankingBars data={FORNECEDORES_MAIS_UTILIZADOS_EXEMPLO} color="var(--chart-3)" />
          </ChartCard>
          <ChartCard title="Vendas por atendente" subtitle="Reservas fechadas no período" sample>
            <BarChart data={VENDAS_POR_ATENDENTE_EXEMPLO} valueType="number" colors={['var(--chart-1)']} />
          </ChartCard>
          <ChartCard title="Comparativo ano a ano" subtitle="Faturamento por trimestre (R$ mil)" sample>
            <BarChart
              data={COMPARATIVO_ANO_A_ANO_EXEMPLO.data}
              seriesLabels={COMPARATIVO_ANO_A_ANO_EXEMPLO.seriesLabels}
              colors={['#a9c3d8', 'var(--chart-1)']}
              valueType="number"
              showValueLabels={false}
            />
          </ChartCard>
        </div>
      </section>

      <section className="admin-dashboard__section">
        <div className="admin-dashboard__section-head">
          <h2>Composição</h2>
          <p>Como o faturamento e a base de clientes se dividem no período.</p>
        </div>
        <div className="admin-dashboard__grid admin-dashboard__grid--3">
          <ChartCard title="Tipo de produto" sample>
            <DonutChart data={DISTRIBUICAO_PRODUTO_EXEMPLO} />
          </ChartCard>
          <ChartCard title="Formas de pagamento" sample>
            <DonutChart data={FORMAS_PAGAMENTO_EXEMPLO} colors={['var(--chart-3)', 'var(--chart-1)', 'var(--chart-4)', 'var(--chart-5)']} />
          </ChartCard>
          <ChartCard title="Origem dos clientes" sample>
            <DonutChart
              data={ORIGEM_CLIENTES_EXEMPLO}
              colors={['var(--chart-5)', 'var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)', 'var(--color-navy-900)']}
            />
          </ChartCard>
        </div>
      </section>

      <section className="admin-dashboard__section">
        <div className="admin-dashboard__section-head">
          <h2>Funil de vendas</h2>
          <p>
            Baseado no status real das solicitações de reserva. Como o sistema hoje só registra a solicitação a partir da
            cotação, o funil tem 3 estágios (sem um estágio de "lead" anterior a isso).
          </p>
        </div>
        <div className="admin-dashboard__grid admin-dashboard__grid--1">
          <ChartCard title="Cotação → em atendimento → fechamento" subtitle={`Todas as solicitações (${funil?.cotacoesRecebidas ?? 0})`}>
            {funil && funil.cotacoesRecebidas > 0 ? (
              <FunnelChart stages={funilEstagios} />
            ) : (
              <p className="admin-dashboard__empty">
                {carregando ? 'Carregando...' : 'Ainda não há solicitações de reserva registradas no banco.'}
              </p>
            )}
          </ChartCard>
        </div>
      </section>

      <section className="admin-dashboard__section">
        <div className="admin-dashboard__section-head">
          <h2>Cotações, pagamentos e oportunidades</h2>
          <p>O que precisa de atenção operacional agora.</p>
        </div>
        <div className="admin-dashboard__grid admin-dashboard__grid--2">
          <ChartCard title="Cotações pendentes de resposta" subtitle={`${resumo?.cotacoesPendentes?.length ?? 0} aguardando retorno`}>
            <DataTable
              columns={colunasCotacoes}
              rows={resumo?.cotacoesPendentes ?? []}
              emptyMessage={carregando ? 'Carregando...' : 'Nenhuma cotação pendente no momento.'}
            />
          </ChartCard>

          <ChartCard title="Reservas com pagamento pendente" subtitle={`${RESERVAS_PAGAMENTO_PENDENTE_EXEMPLO.length} em aberto`} sample>
            <DataTable columns={PAGAMENTOS_COLUNAS} rows={RESERVAS_PAGAMENTO_PENDENTE_EXEMPLO} />
          </ChartCard>

          <ChartCard
            title="Próximas viagens"
            subtitle={`${proximasViagens.length} embarque(s) na janela selecionada`}
            legend={
              <div className="admin-toggle admin-toggle--sm" role="group" aria-label="Janela de embarque">
                <button type="button" className={janelaViagens === 7 ? 'is-active' : ''} onClick={() => setJanelaViagens(7)}>
                  7 dias
                </button>
                <button type="button" className={janelaViagens === 30 ? 'is-active' : ''} onClick={() => setJanelaViagens(30)}>
                  30 dias
                </button>
              </div>
            }
          >
            <DataTable
              columns={VIAGENS_COLUNAS}
              rows={proximasViagens}
              emptyMessage={carregando ? 'Carregando...' : 'Nenhum embarque nessa janela.'}
            />
          </ChartCard>

          <ChartCard title="Clientes inativos" subtitle="Sem solicitação há 60+ dias — oportunidade de reativação">
            <DataTable
              columns={INATIVOS_COLUNAS}
              rows={resumo?.clientesInativos ?? []}
              emptyMessage={carregando ? 'Carregando...' : 'Nenhum cliente inativo no momento.'}
            />
          </ChartCard>
        </div>
      </section>

      {cancelando && (
        <Modal
          title="Cancelar solicitação"
          onClose={() => atualizandoId === null && setCancelando(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setCancelando(null)}
                disabled={atualizandoId !== null}
              >
                Voltar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-dashboard__btn-danger"
                onClick={() => alterarStatus(cancelando, 'CANCELADA')}
                disabled={atualizandoId !== null}
              >
                {atualizandoId !== null ? 'Cancelando...' : 'Cancelar solicitação'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Deseja cancelar a solicitação <strong>#{cancelando.id}</strong> de <strong>{cancelando.cliente}</strong> para{' '}
            <strong>{cancelando.destino}</strong>? O cliente verá a situação como "Cancelada" e ela sairá desta lista.
          </p>
          {erroStatus && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }} role="alert">
              {erroStatus}
            </p>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminDashboard