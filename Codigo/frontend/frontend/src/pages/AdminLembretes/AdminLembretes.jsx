import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import Badge from '../../components/Admin/Badge/Badge'
import { listarLembretesCheckin } from '../../services/lembretes'
import { listarViagens } from '../../services/viagens'
import { formatDate, formatDateTime } from '../../utils/format'
import {
  MAX_TENTATIVAS,
  ROTULO_LEMBRETE,
  STATUS_LEMBRETE,
  filtrarPorStatus,
  juntarComViagens,
  orientacaoDoLembrete,
  ordenarPorPendencia,
  resumirLembretes,
  tomDoLembrete,
} from '../../utils/lembretes'
import './AdminLembretes.css'

function AdminLembretes() {
  const [linhas, setLinhas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [status, setStatus] = useState('')
  const [viagensIndisponiveis, setViagensIndisponiveis] = useState(false)

  async function carregar() {
    setCarregando(true)
    try {
      const [lembretes, viagens] = await Promise.all([
        listarLembretesCheckin(),
        listarViagens().catch(() => null),
      ])
      setViagensIndisponiveis(viagens === null)
      setLinhas(ordenarPorPendencia(juntarComViagens(lembretes ?? [], viagens ?? [])))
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

  const resumo = useMemo(() => resumirLembretes(linhas), [linhas])
  const filtradas = useMemo(() => filtrarPorStatus(linhas, status), [linhas, status])

  const COLUNAS = [
    {
      key: 'viagem',
      label: 'Viagem',
      render: (row) => (row.destino ? `${row.destino} (#${row.viagemId})` : `Viagem #${row.viagemId}`),
    },
    { key: 'ida', label: 'Ida', render: (row) => formatDate(row.dataIda) },
    {
      key: 'status',
      label: 'Situação',
      render: (row) => <Badge tone={tomDoLembrete(row.status)}>{ROTULO_LEMBRETE[row.status] ?? row.status}</Badge>,
    },
    { key: 'tentativas', label: 'Tentativas', render: (row) => `${row.tentativas} de ${MAX_TENTATIVAS}` },
    {
      key: 'quando',
      label: 'Último envio',
      render: (row) => formatDateTime(row.enviadoEm ?? row.ultimaTentativaEm),
    },
    { key: 'orientacao', label: 'O que fazer', render: (row) => orientacaoDoLembrete(row) },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Lembretes de check-in"
      subtitle="Acompanhe o envio automático dos lembretes e identifique os clientes que precisam de contato manual."
      actions={
        <button type="button" className="btn btn--outline" onClick={carregar} disabled={carregando}>
          {carregando ? 'Atualizando...' : 'Atualizar'}
        </button>
      }
    >
      {erro && (
        <p className="admin-dashboard__error" role="alert">
          Não foi possível carregar os lembretes: {erro}
        </p>
      )}
      {viagensIndisponiveis && !erro && (
        <p className="admin-lembretes__aviso" role="status">
          Não foi possível carregar os dados das viagens: os lembretes aparecem só com o número da viagem.
        </p>
      )}

      <section className="admin-lembretes__kpis">
        <KpiCard label="Enviados" value={resumo.ENVIADO} format="number" comparativo="lembretes entregues" />
        <KpiCard label="Com falha" value={resumo.FALHA} format="number" comparativo="precisam de atenção" />
        <KpiCard label="Sem e-mail" value={resumo.SEM_EMAIL} format="number" comparativo="contato por outro canal" />
      </section>

      <ChartCard
        title="Lembretes"
        subtitle={`${filtradas.length} de ${linhas.length} lembrete(s)${status ? ' (filtrado)' : ''}`}
      >
        <div className="admin-lembretes__filtros">
          <select
            className="admin-lembretes__select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filtrar por situação"
          >
            <option value="">Todas as situações</option>
            {STATUS_LEMBRETE.map((opcao) => (
              <option key={opcao.value} value={opcao.value}>
                {opcao.label}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={COLUNAS}
          rows={filtradas}
          emptyMessage={
            carregando
              ? 'Carregando...'
              : status === 'FALHA'
                ? 'Nenhum lembrete com falha.'
                : status === 'SEM_EMAIL'
                  ? 'Nenhum cliente sem e-mail.'
                  : status
                    ? 'Nenhum lembrete nessa situação.'
                    : 'Nenhum lembrete registrado ainda.'
          }
        />
      </ChartCard>

      <p className="admin-lembretes__nota">
        Os lembretes são enviados automaticamente todos os dias às 8h, no prazo de check-in de cada companhia. Quando o
        envio falha ou o cliente não tem e-mail, localize o cliente em <Link to="/admin/clientes">Clientes</Link> e
        entre em contato por outro canal. Os dados de contato não aparecem aqui.
      </p>
    </AdminLayout>
  )
}

export default AdminLembretes
