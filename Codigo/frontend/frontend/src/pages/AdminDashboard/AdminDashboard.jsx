import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import useIdioma from '../../hooks/useIdioma'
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
import { getAdminNome } from '../../services/sessao'
import { formatCurrencyCents, formatDateShort, formatDate } from '../../utils/format'
import './AdminDashboard.css'

const PERIODOS = [
  { key: 'trimestre', label: '3 meses', months: 3 },
  { key: 'semestre', label: '6 meses', months: 6 },
  { key: 'ano', label: '12 meses', months: 12 },
]

/** Todas as abas utilizam dados reais do banco. */
const ABAS = [
  { key: 'visao-geral', label: 'Visão geral', icon: 'M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7zM13.5 13.5h7v7h-7z' },
  { key: 'vendas', label: 'Vendas e clientes', icon: 'M3.5 17 9.5 11l4 4 7-7.5M15 7.5h5.5V13' },
  { key: 'financeiro', label: 'Financeiro e operação', icon: 'M3 6h18v13H3zM3 10h18M16.6 14.5h.01' },
]

function saudacaoDoDia(data = new Date()) {
  const hora = data.getHours()
  if (hora < 12) return 'Bom dia'
  if (hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

function plural(n, singular, pluralTexto) {
  return `${n} ${n === 1 ? singular : pluralTexto}`
}

function IconeTraco({ d, size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/** Cabeçalho de seção com marcador colorido e descrição curta. */
function SecaoCabecalho({ titulo, descricao }) {
  return (
    <div className="admin-dashboard__section-head">
      <h2>{titulo}</h2>
      {descricao && <p>{descricao}</p>}
    </div>
  )
}

/** Faixa de boas-vindas com os atalhos do que precisa de atenção hoje. */
function Boasvindas({ nome, mensagem, atalhos, carregando }) {
  const { locale } = useIdioma()
  const dataExtenso = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section className="admin-hero" aria-label="Resumo do dia">
      <svg className="admin-hero__route" viewBox="0 0 520 170" aria-hidden="true">
        <path d="M6 150C110 20 250 190 372 66S498 28 512 14" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="6" cy="150" r="5" fill="currentColor" />
        <path d="M512 14l-26 4 7 8-9 3 14 10 14-25z" fill="currentColor" />
      </svg>

      <div className="admin-hero__text">
        <span className="admin-hero__date">{dataExtenso}</span>
        <h2>
          {saudacaoDoDia()}, {nome}!
        </h2>
        <p>{carregando ? 'Carregando o resumo da operação...' : mensagem}</p>
      </div>

      <div className="admin-hero__shortcuts">
        {atalhos.map((atalho) => (
          <Link key={atalho.label} to={atalho.to} className={`admin-hero__chip${atalho.alerta ? ' is-alert' : ''}`}>
            <strong>{carregando ? '–' : atalho.valor}</strong>
            <span>{atalho.label}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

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
      <Badge dot tone={urgenciaPorDiasEmAberto(row.diasEmAberto)}>
        {row.diasEmAberto === 0 ? 'hoje' : row.diasEmAberto === 1 ? 'há 1 dia' : `há ${row.diasEmAberto} dias`}
      </Badge>
    ),
  },
  {
    key: 'status',
    label: 'Situação',
    render: (row) => <Badge dot tone={row.status.toLowerCase()}>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
  },
]

const PAGAMENTOS_COLUNAS = [
  { key: 'cliente', label: 'Cliente' },
  { key: 'valor', label: 'Valor', align: 'right', render: (row) => formatCurrencyCents(row.valor) },
  { key: 'vencimento', label: 'Vencimento', render: (row) => formatDate(row.vencimento) },
  {
    key: 'situacao',
    label: 'Situação',
    align: 'right',
    render: (row) => <Badge dot tone={row.situacao}>{SITUACAO_LABEL[row.situacao]}</Badge>,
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
 * Dashboard administrativo em abas, com métricas calculadas pelo backend.
 * Financeiro: valor de vendas contratadas (não equivale a caixa recebido),
 * pagamentos em aberto e dados das viagens efetivamente cadastradas.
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
        if (ativo) {
          setResumo(null)
          setErro(erroCarregar.message)
        }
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
  const financeiro = resumo?.financeiro
  const variacaoFaturamento = financeiro?.faturamentoMesAnterior > 0
    ? ((financeiro.faturamentoMes - financeiro.faturamentoMesAnterior) / financeiro.faturamentoMesAnterior) * 100
    : null
  const paraRanking = (itens) => (itens ?? []).map((item) => ({ label: item.rotulo, value: Number(item.valor) }))
  const faturamentoMensal = paraRanking(financeiro?.faturamentoMensal)
  const comparativoTrimestral = (financeiro?.comparativoTrimestral ?? []).map((item) => ({
    label: item.rotulo, values: item.values.map(Number),
  }))
  const pagamentosPendentes = financeiro?.pagamentosPendentes ?? []
  const formasPagamento = paraRanking(financeiro?.formasPagamento)
  const fornecedores = paraRanking(financeiro?.fornecedoresMaisUtilizados)
  const situacaoValores = paraRanking(financeiro?.situacaoValores)
  const modais = paraRanking(financeiro?.modaisTransporte)
  const statusViagens = paraRanking(financeiro?.statusViagens).filter((item) => item.value > 0)
  const comValores = (itens) => itens.some((item) => item.value > 0)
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

  const primeiraCarga = carregando && !resumo
  const tendencia = (serie) => (serie.length > 1 ? serie.map((p) => p.value) : undefined)

  const nomeAdmin = (getAdminNome() || 'Administrador').trim().split(' ')[0]
  const pagamentosVencidosQtd = pagamentosPendentes.filter((p) => p.situacao === 'atrasada').length
  const embarquesEm7Dias = (resumo?.proximasViagens ?? []).filter((v) => v.diasRestantes <= 7).length
  const mensagemBoasVindas =
    cotacoesUrgentes > 0
      ? `${plural(cotacoesUrgentes, 'cotação espera', 'cotações esperam')} resposta há 5 dias ou mais. Vale começar por elas.`
      : cotacoes.length > 0
        ? `${plural(cotacoes.length, 'cotação aguarda', 'cotações aguardam')} retorno, nenhuma com atraso.`
        : 'Nenhuma cotação pendente. A operação está em dia.'
  const atalhosHoje = [
    { label: 'Cotações pendentes', valor: cotacoes.length, to: '/admin/reservas/solicitacoes', alerta: cotacoesUrgentes > 0 },
    { label: 'Embarques em 7 dias', valor: embarquesEm7Dias, to: '/admin/reservas/viagens' },
    { label: 'Pagamentos vencidos', valor: pagamentosVencidosQtd, to: '/admin/financeiro', alerta: pagamentosVencidosQtd > 0 },
  ]

  const vazio = (mensagem) =>
    carregando ? (
      <div className="chart-skeleton" aria-hidden="true">
        {[46, 70, 54, 88, 62, 96, 74].map((h, i) => (
          <span key={i} style={{ height: `${h}%` }} />
        ))}
      </div>
    ) : (
      <div className="admin-dashboard__empty">
        <span className="admin-dashboard__empty-icon">
          <IconeTraco d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" size={22} />
        </span>
        <p>{mensagem}</p>
      </div>
    )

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

      <Boasvindas nome={nomeAdmin} mensagem={mensagemBoasVindas} atalhos={atalhosHoje} carregando={primeiraCarga} />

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
            <IconeTraco d={aba.icon} size={16} />
            {aba.label}
          </button>
        ))}
      </div>

      {/* ---------------- VISÃO GERAL ---------------- */}
      {abaAtiva === 'visao-geral' && (
        <div id="painel-visao-geral" role="tabpanel" aria-labelledby="aba-visao-geral" className="admin-dashboard__panel">
          <section className="admin-dashboard__kpis">
            <KpiCard
              label="Reservas no período"
              icon="calendar"
              accent="blue"
              loading={primeiraCarga}
              trend={tendencia(reservasPorMes)}
              value={kpisReais?.reservasNoPeriodo ?? 0}
              format="number"
              variation={variacaoReservas}
              comparativo={`vs. anterior (${kpisReais?.reservasPeriodoAnterior ?? 0})`}
            />
            <KpiCard
              label="Taxa de conversão"
              icon="percent"
              accent="teal"
              loading={primeiraCarga}
              value={kpisReais?.taxaConversaoPercentual ?? 0}
              format="percent"
              variation={null}
              comparativo="cotações que viraram reserva"
            />
            <KpiCard
              label="Cotações pendentes"
              icon="inbox"
              accent={cotacoesUrgentes > 0 ? 'red' : 'amber'}
              loading={primeiraCarga}
              value={cotacoes.length}
              format="number"
              variation={null}
              comparativo={cotacoesUrgentes > 0 ? `${cotacoesUrgentes} há 5+ dias` : 'nenhuma atrasada'}
            />
            <KpiCard
              label="Embarques em 30 dias"
              icon="plane"
              accent="purple"
              loading={primeiraCarga}
              value={embarquesEm30Dias}
              format="number"
              variation={null}
              comparativo="confirmadas e em análise"
            />
          </section>

          <section className="admin-dashboard__section">
            <SecaoCabecalho titulo="Precisa de atenção" descricao="O que está esperando uma ação da equipe." />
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
                  emphasis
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
                  emphasis
                  columns={VIAGENS_COLUNAS}
                  rows={viagensNaJanela.slice(0, LIMITE_LISTA)}
                  emptyMessage={carregando ? 'Carregando...' : 'Nenhum embarque nessa janela.'}
                />
              </ChartCard>
            </div>
          </section>

          <section className="admin-dashboard__section">
            <SecaoCabecalho titulo="Desempenho" descricao="Como as reservas evoluem e onde as solicitações se perdem." />
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Volume de reservas" subtitle={`Últimos ${periodo.months} meses`}>
                {primeiraCarga ? vazio() : <AreaLineChart data={reservasPorMes} color="var(--chart-1)" valueType="number" />}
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
              {primeiraCarga ? vazio() : <AreaLineChart data={novosClientesPorMes} color="var(--chart-5)" valueType="number" />}
            </ChartCard>
          </div>

          <ChartCard
            title="Clientes inativos"
            subtitle="Sem solicitação há 60+ dias — oportunidade de reativação"
            legend={<VerTodas to="/admin/clientes">Ver clientes</VerTodas>}
          >
            <DataTable
              emphasis
              columns={INATIVOS_COLUNAS}
              rows={(resumo?.clientesInativos ?? []).slice(0, 8)}
              emptyMessage={carregando ? 'Carregando...' : 'Nenhum cliente inativo no momento.'}
            />
          </ChartCard>
        </div>
      )}

      {/* ---------------- FINANCEIRO E OPERAÇÃO (DADOS REAIS) ---------------- */}
      {abaAtiva === 'financeiro' && (
        <div id="painel-financeiro" role="tabpanel" aria-labelledby="aba-financeiro" className="admin-dashboard__panel">
          <p className="admin-dashboard__info">
            Valores de vendas confirmadas pelo cadastro da viagem, usando o valor final do lançamento quando disponível.
            <strong> Faturamento contratado não significa valor recebido.</strong> O sistema ainda não registra a data da quitação.
            Os indicadores de pendência consideram todos os pagamentos atualmente em aberto.
          </p>

          <section className="admin-dashboard__kpis">
            <KpiCard
              label="Vendas contratadas no mês"
              icon="wallet"
              accent="blue"
              loading={primeiraCarga}
              trend={tendencia(faturamentoMensal)}
              value={financeiro?.faturamentoMes ?? 0}
              format="currencyCents"
              variation={variacaoFaturamento}
              comparativo={`vs. mês anterior (${formatCurrencyCents(financeiro?.faturamentoMesAnterior)})`}
            />
            <KpiCard
              label="Ticket médio do mês"
              icon="tag"
              accent="teal"
              loading={primeiraCarga}
              value={financeiro?.ticketMedioMes ?? 0}
              format="currencyCents"
              variation={null}
              comparativo={`${financeiro?.quantidadeVendasMes ?? 0} viagem(ns) confirmada(s)`}
            />
            <KpiCard
              label="Pagamentos em aberto"
              icon="receipt"
              accent="amber"
              loading={primeiraCarga}
              value={financeiro?.contasAReceber ?? 0}
              format="currencyCents"
              variation={null}
              comparativo="total pendente de recebimento"
            />
            <KpiCard
              label="Pagamentos vencidos"
              icon="alert"
              accent="red"
              loading={primeiraCarga}
              value={financeiro?.pagamentosVencidos ?? 0}
              format="currencyCents"
              variation={null}
              comparativo="pendências com vencimento anterior a hoje"
            />
          </section>

          <section className="admin-dashboard__section">
            <SecaoCabecalho titulo="Financeiro" descricao="Vendas contratadas, pagamentos e formas de pagamento." />
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Vendas contratadas" subtitle={`Últimos ${periodo.months} meses · pela data de cadastro`}>
                {comValores(faturamentoMensal) ? (
                  <AreaLineChart data={faturamentoMensal} color="var(--chart-1)" valueType="currency" />
                ) : vazio('Não há viagens confirmadas com valor nesse período.')}
              </ChartCard>
              <ChartCard title="Comparativo ano a ano" subtitle="Vendas confirmadas por trimestre (R$)">
                {comparativoTrimestral.some((item) => item.values.some((valor) => valor > 0)) ? (
                  <BarChart
                    data={comparativoTrimestral}
                    seriesLabels={[String(financeiro.anoAnterior), String(financeiro.anoAtual)]}
                    colors={['#a9c3d8', 'var(--chart-1)']}
                    valueType="currency"
                    showValueLabels={false}
                  />
                ) : vazio('Ainda não há viagens confirmadas nesses dois anos.')}
              </ChartCard>
              <ChartCard
                title="Pagamentos pendentes"
                subtitle={`${pagamentosPendentes.length} lançamento(s) em aberto · vencidos primeiro`}
                legend={<VerTodas to="/admin/financeiro">Abrir financeiro</VerTodas>}
              >
                <DataTable
                  emphasis
                  columns={PAGAMENTOS_COLUNAS}
                  rows={pagamentosPendentes.slice(0, LIMITE_LISTA)}
                  emptyMessage={carregando ? 'Carregando...' : 'Nenhum pagamento pendente no momento.'}
                />
              </ChartCard>
              <ChartCard title="Formas de pagamento" subtitle={`Lançamentos das viagens confirmadas nos últimos ${periodo.months} meses`}>
                {comValores(formasPagamento) ? (
                  <DonutChart data={formasPagamento} colors={['var(--chart-3)', 'var(--chart-1)', 'var(--chart-4)']} />
                ) : vazio('Ainda não há formas de pagamento registradas nesse período.')}
              </ChartCard>
            </div>
          </section>

          <section className="admin-dashboard__section">
            <SecaoCabecalho titulo="Fornecedores e recebimentos" descricao="Quem mais atende as viagens e como estão os valores." />
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Fornecedores mais utilizados" subtitle={`Viagens confirmadas nos últimos ${periodo.months} meses`}>
                {comValores(fornecedores) ? (
                  <RankingBars data={fornecedores} color="var(--chart-3)" />
                ) : vazio('Nenhum fornecedor registrado em viagens confirmadas no período.')}
              </ChartCard>
              <ChartCard title="Situação dos valores" subtitle={`Valores de viagens confirmadas nos últimos ${periodo.months} meses`}>
                {comValores(situacaoValores) ? (
                  <BarChart data={situacaoValores} valueType="currency" colors={['var(--chart-1)']} />
                ) : vazio('Nenhum valor de viagem disponível nesse período.')}
              </ChartCard>
            </div>
          </section>

          <section className="admin-dashboard__section">
            <SecaoCabecalho titulo="Perfil das viagens" descricao="Meios de transporte e situação das viagens cadastradas." />
            <div className="admin-dashboard__grid admin-dashboard__grid--2">
              <ChartCard title="Modais de transporte" subtitle={`Viagens confirmadas nos últimos ${periodo.months} meses`}>
                {comValores(modais) ? (
                  <DonutChart data={modais} />
                ) : vazio('Nenhum modal de transporte registrado no período.')}
              </ChartCard>
              <ChartCard title="Situação das viagens" subtitle={`Viagens cadastradas nos últimos ${periodo.months} meses`}>
                {comValores(statusViagens) ? (
                  <DonutChart data={statusViagens} colors={['var(--chart-1)', 'var(--chart-5)']} />
                ) : vazio('Nenhuma viagem cadastrada nesse período.')}
              </ChartCard>
            </div>
          </section>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminDashboard