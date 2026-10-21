import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
import { buscarResumoDashboard } from '../../services/dashboard'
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

/** Abas: a regra é simples — as duas primeiras usam dados reais do banco, a terceira é prévia. */
const ABAS = [
  { key: 'visao-geral', label: 'Visão geral' },
  { key: 'vendas', label: 'Vendas e clientes' },
  { key: 'financeiro', label: 'Financeiro e equipe', exemplo: true },
]

/** Nas listas da visão geral mostramos só os itens mais urgentes; o resto fica na tela própria. */
const LIMITE_LISTA = 5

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

/** Lista somente leitura: a mudança de status é feita em /admin/reservas/solicitacoes. */
const COTACOES_COLUNAS = [
  { key: 'cliente', label: 'Cliente' },
  { key: 'destino', label: 'Destino' },
  {
    key: 'diasEmAberto',
    label: 'Em aberto',
    render: (row) => (
      <Badge tone={urgenciaPorDiasEmAberto(row.diasEmAberto)}>
        {row.diasEmAberto === 0 ? 'hoje' : row.diasEmAberto === 1 ? 'há 1 dia' : `há ${row.diasEmAberto} dias`}
      </Badge>
    ),
  },
  {
    key: 'status',
    label: 'Situação',
    render: (row) => <Badge tone={row.status.toLowerCase()}>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
  },
]

const PAGAMENTOS_COLUNAS = [
  { key: 'cliente', label: 'Cliente' },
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

function VerTodas({ to, children }) {
  return (
    <Link to={to} className="admin-dashboard__link">
      {children} →
    </Link>
  )
}

/**
 * Dashboard principal do painel administrativo, organizado em abas para não
 * despejar ~20 widgets de uma vez:
 *
 *  - Visão geral: KPIs essenciais + o que precisa de atenção agora (dados reais)
 *  - Vendas e clientes: rankings, crescimento e reativação (dados reais)
 *  - Financeiro e equipe: prévia com dados de exemplo (módulos ainda não existem
 *    no backend — ver src/data/adminDashboardSample.js). Um único aviso no topo
 *    da aba substitui a etiqueta "exemplo" em cada card.
 *
 * A aba ativa fica na URL (?aba=vendas), então refresh e botão "voltar" funcionam.
 */
function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams()
  const abaParam = searchParams.get('aba')
  const abaAtiva = ABAS.some((a) => a.key === abaParam) ? abaParam : 'visao-geral'

  const [periodoKey, setPeriodoKey] = useState('semestre')
  const [janelaViagens, setJanelaViagens] = useState(30)
  const [resumo, setResumo] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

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
  }, [periodo])

  const selecionarAba = (key) => {
    setSearchParams(key === 'visao-geral' ? {} : { aba: key }, { replace: true })
  }

  // Mais urgentes primeiro: quem espera resposta há mais tempo aparece no topo.
  const cotacoes = useMemo(
    () => [...(resumo?.cotacoesPendentes ?? [])].sort((a, b) => b.diasEmAberto - a.diasEmAberto),
    [resumo],
  )
  const cotacoesUrgentes = cotacoes.filter((c) => c.diasEmAberto >= 5).length

  const viagensNaJanela = useMemo(
    () => (resumo?.proximasViagens ?? []).filter((viagem) => viagem.diasRestantes <= janelaViagens),
    [resumo, janelaViagens],
  )
  const embarquesEm30Dias = (resumo?.proximasViagens ?? []).length

  const kpisReais = resumo?.kpis
  const variacaoReservas =
    kpisReais && kpisReais.reservasPeriodoAnterior > 0
      ? ((kpisReais.reservasNoPeriodo - kpisReais.reservasPeriodoAnterior) / kpisReais.reservasPeriodoAnterior) * 100
      : null

  const destinosRanking = (resumo?.destinosMaisVendidos ?? []).map((d) => ({ label: d.rotulo, value: d.valor }))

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

  const vazio = (mensagem) => <p className="admin-dashboard__empty">{carregando ? 'Carregando...' : mensagem}</p>

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Visão geral"
      subtitle="Acompanhe a operação da C3T Viagens."
      actions={
        <div className="admin-toggle" role="group" aria-label="Período dos gráficos">
          {PERIODOS.map((p) => (
            <button key={p.key} type="button" className={p.key === periodoKey ? 'is-active' : ''} onClick={() => setPeriodoKey(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar os dados do banco: {erro}</p>}

      <div className="admin-tabs" role="tablist" aria-label="Seções do dashboard">
        {ABAS.map((aba) => (
          <button
            key={aba.key}
            id={`aba-${aba.key}`}
            type="button"
            role="tab"
            aria-selected={abaAtiva === aba.key}
            aria-controls={`painel-${aba.key}`}
            className={`admin-tabs__tab${abaAtiva === aba.key ? ' is-active' : ''}`}
            onClick={() => selecionarAba(aba.key)}
          >
            {aba.label}
            {aba.exemplo && <span className="admin-tabs__tag">exemplo</span>}
          </button>
        ))}
      </div>

      {/* ---------------- VISÃO GERAL ---------------- */}
      {abaAtiva === 'visao-geral' && (
        <div id="painel-visao-geral" role="tabpanel" aria-labelledby="aba-visao-geral" className="admin-dashboard__panel">
          <section className="admin-dashboard__kpis">
            <KpiCard
              label="Reservas no período"
              value={kpisReais?.reservasNoPeriodo ?? 0}
              format="number"
              variation={variacaoReservas}
              comparativo={`vs. anterior (${kpisReais?.reservasPeriodoAnterior ?? 0})`}
            />
            <KpiCard
              label="Taxa de conversão"
              value={kpisReais?.taxaConversaoPercentual ?? 0}
              format="percent"
              variation={null}
              comparativo="cotações que viraram reserva"
            />
            <KpiCard
              label="Cotações pendentes"
              value={cotacoes.length}
              format="number"
              variation={null}
              comparativo={cotacoesUrgentes > 0 ? `${cotacoesUrgentes} há 5+ dias` : 'nenhuma atrasada'}
            />
            <KpiCard
              label="Embarques em 30 dias"
              value={embarquesEm30Dias}
              format="number"
              variation={null}
              comparativo="confirmadas e em análise"
            />
          </section>

          <section className="admin-dashboard__section">
            <div className="admin-dashboard__section-head">
              <h2>Precisa de atenção</h2>
            </div>
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard
                title="Cotações pendentes de resposta"
                subtitle={
                  cotacoes.length > LIMITE_LISTA
                    ? `Mostrando as ${LIMITE_LISTA} mais antigas de ${cotacoes.length}`
                    : `${cotacoes.length} aguardando retorno`
                }
                legend={<VerTodas to="/admin/reservas/solicitacoes">Ver todas</VerTodas>}
              >
                <DataTable
                  columns={COTACOES_COLUNAS}
                  rows={cotacoes.slice(0, LIMITE_LISTA)}
                  emptyMessage={carregando ? 'Carregando...' : 'Nenhuma cotação pendente no momento.'}
                />
              </ChartCard>

              <ChartCard
                title="Próximas viagens"
                subtitle={
                  viagensNaJanela.length > LIMITE_LISTA
                    ? `Mostrando ${LIMITE_LISTA} de ${viagensNaJanela.length} embarques`
                    : `${viagensNaJanela.length} embarque(s) na janela`
                }
                legend={
                  <>
                    <div className="admin-toggle admin-toggle--sm" role="group" aria-label="Janela de embarque">
                      <button type="button" className={janelaViagens === 7 ? 'is-active' : ''} onClick={() => setJanelaViagens(7)}>
                        7 dias
                      </button>
                      <button type="button" className={janelaViagens === 30 ? 'is-active' : ''} onClick={() => setJanelaViagens(30)}>
                        30 dias
                      </button>
                    </div>
                    <VerTodas to="/admin/reservas/viagens">Ver todas</VerTodas>
                  </>
                }
              >
                <DataTable
                  columns={VIAGENS_COLUNAS}
                  rows={viagensNaJanela.slice(0, LIMITE_LISTA)}
                  emptyMessage={carregando ? 'Carregando...' : 'Nenhum embarque nessa janela.'}
                />
              </ChartCard>
            </div>
          </section>

          <section className="admin-dashboard__section">
            <div className="admin-dashboard__section-head">
              <h2>Desempenho</h2>
            </div>
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Volume de reservas" subtitle={`Últimos ${periodo.months} meses`}>
                <AreaLineChart data={reservasPorMes} color="var(--chart-3)" valueType="number" />
              </ChartCard>
              <ChartCard title="Funil de vendas" subtitle={`Todas as solicitações (${funil?.cotacoesRecebidas ?? 0})`}>
                {funil && funil.cotacoesRecebidas > 0 ? (
                  <FunnelChart stages={funilEstagios} />
                ) : (
                  vazio('Ainda não há solicitações de reserva registradas.')
                )}
              </ChartCard>
            </div>
          </section>
        </div>
      )}

      {/* ---------------- VENDAS E CLIENTES ---------------- */}
      {abaAtiva === 'vendas' && (
        <div id="painel-vendas" role="tabpanel" aria-labelledby="aba-vendas" className="admin-dashboard__panel">
          <div className="admin-dashboard__grid admin-dashboard__grid--2">
            <ChartCard title="Destinos mais vendidos" subtitle="Nº de reservas no período">
              {destinosRanking.length > 0 ? (
                <RankingBars data={destinosRanking} color="var(--chart-1)" />
              ) : (
                vazio('Ainda não há solicitações suficientes para montar este ranking.')
              )}
            </ChartCard>
            <ChartCard title="Novos clientes cadastrados" subtitle={`Últimos ${periodo.months} meses`}>
              <AreaLineChart data={novosClientesPorMes} color="var(--chart-4)" valueType="number" />
            </ChartCard>
          </div>

          <ChartCard
            title="Clientes inativos"
            subtitle="Sem solicitação há 60+ dias — oportunidade de reativação"
            legend={<VerTodas to="/admin/clientes">Ver clientes</VerTodas>}
          >
            <DataTable
              columns={INATIVOS_COLUNAS}
              rows={(resumo?.clientesInativos ?? []).slice(0, 8)}
              emptyMessage={carregando ? 'Carregando...' : 'Nenhum cliente inativo no momento.'}
            />
          </ChartCard>
        </div>
      )}

      {/* ---------------- FINANCEIRO E EQUIPE (EXEMPLO) ---------------- */}
      {abaAtiva === 'financeiro' && (
        <div id="painel-financeiro" role="tabpanel" aria-labelledby="aba-financeiro" className="admin-dashboard__panel">
          <p className="admin-dashboard__sample-banner">
            <strong>Prévia com dados de exemplo.</strong> Financeiro, fornecedores e atendentes ainda não existem no sistema — os
            números abaixo mostram como esta área vai ficar e não refletem a operação real.
          </p>

          <section className="admin-dashboard__kpis">
            {KPIS_EXEMPLO.map(({ id, ...kpi }) => (
              <KpiCard key={id} {...kpi} />
            ))}
          </section>

          <section className="admin-dashboard__section">
            <div className="admin-dashboard__section-head">
              <h2>Financeiro</h2>
            </div>
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Faturamento" subtitle={`Últimos ${periodo.months} meses`}>
                <AreaLineChart data={FATURAMENTO_MENSAL_EXEMPLO.slice(-periodo.months)} color="var(--chart-1)" valueType="currency" />
              </ChartCard>
              <ChartCard title="Comparativo ano a ano" subtitle="Faturamento por trimestre (R$ mil)">
                <BarChart
                  data={COMPARATIVO_ANO_A_ANO_EXEMPLO.data}
                  seriesLabels={COMPARATIVO_ANO_A_ANO_EXEMPLO.seriesLabels}
                  colors={['#a9c3d8', 'var(--chart-1)']}
                  valueType="number"
                  showValueLabels={false}
                />
              </ChartCard>
              <ChartCard title="Reservas com pagamento pendente" subtitle={`${RESERVAS_PAGAMENTO_PENDENTE_EXEMPLO.length} em aberto`}>
                <DataTable columns={PAGAMENTOS_COLUNAS} rows={RESERVAS_PAGAMENTO_PENDENTE_EXEMPLO} />
              </ChartCard>
              <ChartCard title="Formas de pagamento">
                <DonutChart data={FORMAS_PAGAMENTO_EXEMPLO} colors={['var(--chart-3)', 'var(--chart-1)', 'var(--chart-4)', 'var(--chart-5)']} />
              </ChartCard>
            </div>
          </section>

          <section className="admin-dashboard__section">
            <div className="admin-dashboard__section-head">
              <h2>Equipe e fornecedores</h2>
            </div>
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Fornecedores mais utilizados" subtitle="Nº de reservas no período">
                <RankingBars data={FORNECEDORES_MAIS_UTILIZADOS_EXEMPLO} color="var(--chart-3)" />
              </ChartCard>
              <ChartCard title="Vendas por atendente" subtitle="Reservas fechadas no período">
                <BarChart data={VENDAS_POR_ATENDENTE_EXEMPLO} valueType="number" colors={['var(--chart-1)']} />
              </ChartCard>
            </div>
          </section>

          <section className="admin-dashboard__section">
            <div className="admin-dashboard__section-head">
              <h2>Perfil das vendas</h2>
            </div>
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Tipo de produto">
                <DonutChart data={DISTRIBUICAO_PRODUTO_EXEMPLO} />
              </ChartCard>
              <ChartCard title="Origem dos clientes">
                <DonutChart
                  data={ORIGEM_CLIENTES_EXEMPLO}
                  colors={['var(--chart-5)', 'var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)', 'var(--color-navy-900)']}
                />
              </ChartCard>
            </div>
          </section>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminDashboard