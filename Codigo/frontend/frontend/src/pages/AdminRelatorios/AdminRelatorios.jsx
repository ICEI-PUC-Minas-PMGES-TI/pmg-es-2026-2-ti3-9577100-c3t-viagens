import { useEffect, useMemo, useRef, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import AreaLineChart from '../../components/Admin/charts/AreaLineChart'
import BarChart from '../../components/Admin/charts/BarChart'
import { buscarOpcoesRelatorio, buscarRelatorioGerencial } from '../../services/relatoriosApi'
import { formatCurrencyCents, formatDateTime, formatNumber, formatPercent } from '../../utils/format'
import { hoje } from '../../utils/viagem'
import {
  MODALIDADES_FILTRO,
  baixarCsvRelatorio,
  descreverFiltros,
  filtrosPadrao,
  linhasDeRanking,
  paraSerieDemanda,
  paraSerieVendas,
  semResultados,
  validarFiltros,
} from '../../utils/relatorios'
import './AdminRelatorios.css'

const COLUNAS_PERFIL = [
  { key: 'rotulo', label: 'Faixa' },
  { key: 'valor', label: 'Clientes', align: 'right', render: (row) => formatNumber(row.valor) },
  { key: 'participacao', label: 'Participação', align: 'right', render: (row) => formatPercent(row.participacao) },
]

function AdminRelatorios() {
  const [filtros, setFiltros] = useState(() => filtrosPadrao(hoje()))
  const [opcoes, setOpcoes] = useState({ destinos: [], fornecedores: [] })
  const [relatorio, setRelatorio] = useState(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [erros, setErros] = useState({})
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const [erroExportar, setErroExportar] = useState('')
  const requisicao = useRef(0)

  async function gerar(filtrosDaConsulta) {
    const errosEncontrados = validarFiltros(filtrosDaConsulta)
    setErros(errosEncontrados)
    if (Object.keys(errosEncontrados).length > 0) return

    const atual = requisicao.current + 1
    requisicao.current = atual
    setCarregando(true)
    setErro('')
    setErroExportar('')
    try {
      const dados = await buscarRelatorioGerencial(filtrosDaConsulta)
      if (requisicao.current !== atual) return
      setRelatorio(dados)
    } catch (erroConsulta) {
      if (requisicao.current !== atual) return
      if (erroConsulta.campo && ['inicio', 'fim', 'modalidade'].includes(erroConsulta.campo)) {
        setErros({ [erroConsulta.campo]: erroConsulta.message })
      } else {
        setRelatorio(null)
        setErro(erroConsulta.message || 'Não foi possível gerar o relatório.')
      }
    } finally {
      if (requisicao.current === atual) setCarregando(false)
    }
  }

  useEffect(() => {
    let ativo = true
    buscarOpcoesRelatorio()
      .then((dados) => {
        if (ativo) setOpcoes(dados)
      })
      .catch(() => {})
    gerar(filtrosPadrao(hoje()))
    return () => {
      ativo = false
    }
  }, [])

  function alterar(campo) {
    return (event) => {
      const { value } = event.target
      setFiltros((atual) => ({ ...atual, [campo]: value }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
    }
  }

  function limparFiltros() {
    const padrao = filtrosPadrao(hoje())
    setFiltros(padrao)
    gerar(padrao)
  }

  async function exportarPdf() {
    setErroExportar('')
    setGerandoPdf(true)
    try {
      const { baixarRelatorioPdf } = await import('../../utils/relatoriosPdf')
      await baixarRelatorioPdf(relatorio)
    } catch (erroGerar) {
      setErroExportar(`Não foi possível exportar o PDF. O relatório continua disponível: ${erroGerar.message || 'tente novamente.'}`)
    } finally {
      setGerandoPdf(false)
    }
  }

  function exportarCsv() {
    setErroExportar('')
    try {
      baixarCsvRelatorio(relatorio)
    } catch (erroGerar) {
      setErroExportar(`Não foi possível exportar o CSV. O relatório continua disponível: ${erroGerar.message || 'tente novamente.'}`)
    }
  }

  const vazio = semResultados(relatorio)
  const podeExportar = Boolean(relatorio) && !vazio && !carregando

  const linhasFaixas = useMemo(
    () => (relatorio ? linhasDeRanking(relatorio.perfilClientes.faixasDeValor, relatorio.perfilClientes.totalClientes) : []),
    [relatorio],
  )
  const linhasRecorrencia = useMemo(
    () => (relatorio ? linhasDeRanking(relatorio.perfilClientes.recorrencia, relatorio.perfilClientes.totalClientes) : []),
    [relatorio],
  )

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Relatórios"
      title="Relatórios gerenciais e de marketing"
      subtitle="Demanda, vendas e perfil dos clientes para apoiar decisões comerciais."
      actions={
        <div className="admin-relatorios__exportar">
          <button type="button" className="btn btn--outline" onClick={exportarPdf} disabled={!podeExportar || gerandoPdf}>
            {gerandoPdf ? 'Gerando PDF...' : 'Exportar PDF'}
          </button>
          <button type="button" className="btn btn--outline" onClick={exportarCsv} disabled={!podeExportar}>
            Exportar CSV
          </button>
        </div>
      }
    >
      <form
        className="admin-relatorios__filtros"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          gerar(filtros)
        }}
      >
        <label className="admin-relatorios__campo">
          <span>Data inicial</span>
          <input type="date" value={filtros.inicio} onChange={alterar('inicio')} aria-invalid={Boolean(erros.inicio)} />
          {erros.inicio && <small role="alert">{erros.inicio}</small>}
        </label>
        <label className="admin-relatorios__campo">
          <span>Data final</span>
          <input type="date" value={filtros.fim} onChange={alterar('fim')} aria-invalid={Boolean(erros.fim)} />
          {erros.fim && <small role="alert">{erros.fim}</small>}
        </label>
        <label className="admin-relatorios__campo">
          <span>Destino</span>
          <select value={filtros.destino} onChange={alterar('destino')}>
            <option value="">Todos</option>
            {opcoes.destinos.map((destino) => (
              <option key={destino} value={destino}>
                {destino}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-relatorios__campo">
          <span>Fornecedor</span>
          <select value={filtros.fornecedor} onChange={alterar('fornecedor')}>
            <option value="">Todos</option>
            {opcoes.fornecedores.map((fornecedor) => (
              <option key={fornecedor} value={fornecedor}>
                {fornecedor}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-relatorios__campo">
          <span>Modalidade</span>
          <select value={filtros.modalidade} onChange={alterar('modalidade')} aria-invalid={Boolean(erros.modalidade)}>
            {MODALIDADES_FILTRO.map((modalidade) => (
              <option key={modalidade.value} value={modalidade.value}>
                {modalidade.label}
              </option>
            ))}
          </select>
          {erros.modalidade && <small role="alert">{erros.modalidade}</small>}
        </label>
        <div className="admin-relatorios__botoes">
          <button type="submit" className="btn btn--primary" disabled={carregando}>
            {carregando ? 'Gerando...' : 'Gerar relatório'}
          </button>
          <button type="button" className="btn btn--outline" onClick={limparFiltros} disabled={carregando}>
            Limpar filtros
          </button>
        </div>
      </form>

      {erro && (
        <p className="admin-dashboard__error" role="alert">
          {erro}
        </p>
      )}
      {erroExportar && (
        <p className="admin-dashboard__error" role="alert">
          {erroExportar}
        </p>
      )}

      {carregando && !relatorio && !erro && <p className="admin-relatorios__status">Gerando relatório...</p>}
      {carregando && relatorio && (
        <p className="admin-relatorios__status" role="status">
          Atualizando...
        </p>
      )}

      {relatorio && (
        <>
          <p className="admin-relatorios__resumo">{descreverFiltros(relatorio.origemDados)}</p>

          {vazio ? (
            <p className="admin-relatorios__vazio" role="status">
              {relatorio.mensagem}
            </p>
          ) : (
            <>
              <section className="admin-relatorios__kpis">
                <KpiCard
                  label="Solicitações"
                  icon="inbox"
                  accent="blue"
                  value={relatorio.kpis.solicitacoes}
                  format="number"
                  comparativo={`${formatNumber(relatorio.kpis.solicitacoesConfirmadas)} confirmadas`}
                />
                <KpiCard
                  label="Viagens contratadas"
                  icon="plane"
                  accent="purple"
                  value={relatorio.kpis.viagensContratadas}
                  format="number"
                  comparativo={`Total ${formatCurrencyCents(Number(relatorio.kpis.totalVendas))}`}
                />
                <KpiCard
                  label="Conversão"
                  icon="percent"
                  accent="teal"
                  value={relatorio.kpis.conversaoPercentual}
                  format="percent"
                  comparativo="confirmadas / solicitações"
                />
                <KpiCard
                  label="Ticket médio"
                  icon="tag"
                  accent="amber"
                  value={Number(relatorio.kpis.ticketMedio)}
                  format="currencyCents"
                  comparativo="por viagem contratada"
                />
              </section>

              <div className="admin-relatorios__graficos">
                <ChartCard title="Demanda por destino" subtitle="Baseado em solicitações, não em vendas contratadas">
                  {relatorio.demandaPorDestino.length === 0 ? (
                    <p className="admin-relatorios__vazio-card">Nenhuma solicitação no período.</p>
                  ) : (
                    <BarChart data={paraSerieDemanda(relatorio.demandaPorDestino)} />
                  )}
                </ChartCard>
                <ChartCard title="Vendas por mês" subtitle="Valor contratado no mês de cadastro da viagem">
                  <AreaLineChart data={paraSerieVendas(relatorio.vendasPorMes)} valueType="currency" />
                </ChartCard>
              </div>

              <div className="admin-relatorios__graficos">
                <ChartCard
                  title="Perfil dos clientes: valor gasto"
                  subtitle={`${formatNumber(relatorio.perfilClientes.totalClientes)} cliente(s) com compra no período`}
                >
                  <DataTable columns={COLUNAS_PERFIL} rows={linhasFaixas} />
                </ChartCard>
                <ChartCard title="Perfil dos clientes: recorrência" subtitle="Viagens contratadas por cliente no período">
                  <DataTable columns={COLUNAS_PERFIL} rows={linhasRecorrencia} />
                </ChartCard>
              </div>
            </>
          )}

          <section className="admin-relatorios__origem" aria-label="Origem dos dados">
            <h3>Origem dos dados</h3>
            <p>
              Gerado em {formatDateTime(relatorio.origemDados.geradoEm)}. {descreverFiltros(relatorio.origemDados)}.
            </p>
            <ul>
              {relatorio.origemDados.limitacoes.map((limitacao) => (
                <li key={limitacao}>{limitacao}</li>
              ))}
            </ul>
          </section>
        </>
      )}
    </AdminLayout>
  )
}

export default AdminRelatorios