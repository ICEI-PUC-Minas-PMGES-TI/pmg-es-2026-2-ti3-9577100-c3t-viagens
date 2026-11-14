import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import BarChart from '../../components/Admin/charts/BarChart'
import { buscarResumoReceitas } from '../../services/receitas'
import { formatCurrencyCents, formatPercent } from '../../utils/format'
import { hoje } from '../../utils/viagem'
import {
  anosDisponiveis,
  melhorMes,
  paraSerie,
  participacaoNoAno,
  semReceita,
  variacaoPercentual,
} from '../../utils/receitas'
import './AdminReceitas.css'

function AdminReceitas() {
  const anoAtual = Number(hoje().slice(0, 4))
  const [ano, setAno] = useState(anoAtual)
  const [resumo, setResumo] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    buscarResumoReceitas(ano)
      .then((dados) => {
        if (!ativo) return
        setResumo(dados)
        setErro('')
      })
      .catch((erroCarregar) => {
        if (!ativo) return
        setResumo(null)
        setErro(erroCarregar.message)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [ano])

  const anos = useMemo(() => anosDisponiveis(anoAtual), [anoAtual])
  const variacao = resumo ? variacaoPercentual(resumo.totalAno, resumo.totalAnoAnterior) : null
  const melhor = resumo ? melhorMes(resumo.meses) : null
  const vazio = semReceita(resumo)

  const linhas = useMemo(
    () =>
      (resumo?.meses ?? []).map((mes) => ({
        id: mes.mes,
        rotulo: mes.rotulo,
        valor: mes.valor,
        participacao: participacaoNoAno(mes.valor, resumo.totalAno),
      })),
    [resumo],
  )

  const COLUNAS = [
    { key: 'rotulo', label: 'Mês' },
    { key: 'valor', label: 'Receita', align: 'right', render: (row) => formatCurrencyCents(Number(row.valor ?? 0)) },
    { key: 'participacao', label: 'Participação no ano', align: 'right', render: (row) => formatPercent(row.participacao) },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Receitas"
      subtitle="Receita mensal e anual das viagens cadastradas, com o comparativo do ano anterior."
      actions={
        <label className="admin-receitas__ano">
          <span>Ano</span>
          <select value={ano} onChange={(event) => setAno(Number(event.target.value))} aria-label="Ano da receita">
            {anos.map((opcao) => (
              <option key={opcao} value={opcao}>
                {opcao}
              </option>
            ))}
          </select>
        </label>
      }
    >
      {erro && (
        <p className="admin-dashboard__error" role="alert">
          Não foi possível carregar as receitas: {erro}
        </p>
      )}

      {carregando && !resumo && !erro && <p className="admin-receitas__status">Carregando...</p>}
      {carregando && resumo && (
        <p className="admin-receitas__status" role="status">
          Atualizando...
        </p>
      )}

      {resumo && (
        <>
          <section className="admin-receitas__kpis">
            <KpiCard
              label={`Receita de ${resumo.ano}`}
              icon="wallet"
              accent="blue"
              value={Number(resumo.totalAno)}
              format="currencyCents"
              comparativo={`vs. ${resumo.ano - 1}: ${formatCurrencyCents(Number(resumo.totalAnoAnterior))}`}
            />
            <KpiCard
              label={`Receita de ${resumo.ano - 1}`}
              icon="calendar"
              accent="navy"
              value={Number(resumo.totalAnoAnterior)}
              format="currencyCents"
            />
            {variacao === null ? (
              <article className="kpi-card">
                <span className="kpi-card__top">
                  <span className="kpi-card__label">Variação sobre {resumo.ano - 1}</span>
                </span>
                <strong className="kpi-card__value">—</strong>
                <div className="kpi-card__foot">
                  <span className="kpi-card__comparativo">Sem receita em {resumo.ano - 1} para comparar</span>
                </div>
              </article>
            ) : (
              <KpiCard
                label={`Variação sobre ${resumo.ano - 1}`}
                icon="trend"
                accent="teal"
                value={variacao}
                format="percent"
                variation={variacao}
              />
            )}
            <KpiCard
              label="Melhor mês"
              icon="star"
              accent="amber"
              value={melhor ? melhor.centavos / 100 : 0}
              format="currencyCents"
              comparativo={melhor ? melhor.rotulo : 'Sem receita no ano'}
            />
          </section>

          <ChartCard title="Receita por mês" subtitle={`Ano de ${resumo.ano}, em reais`}>
            {vazio ? (
              <p className="admin-receitas__vazio">Nenhuma receita registrada em {resumo.ano}.</p>
            ) : (
              <BarChart data={paraSerie(resumo.meses)} valueType="currency" />
            )}
          </ChartCard>

          {!vazio && (
            <ChartCard title="Detalhe mensal" subtitle="Receita de cada mês e participação no total do ano">
              <DataTable columns={COLUNAS} rows={linhas} />
            </ChartCard>
          )}

          <p className="admin-receitas__nota">
            A receita é contada no mês em que a viagem foi cadastrada e usa o valor da viagem. Viagens canceladas não
            entram. Para acompanhar pagamentos e vencimentos, use a tela Financeiro.
          </p>
        </>
      )}
    </AdminLayout>
  )
}

export default AdminReceitas