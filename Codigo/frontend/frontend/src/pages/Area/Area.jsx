import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import { listarSolicitacoesDoCliente } from '../../services/reservas'
import { encerrarSessao, getClienteId, getClienteNome } from '../../services/sessao'
import './Area.css'

const STATUS_LABEL = {
  PENDENTE: 'Pendente',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

function formatarData(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

const SOLICITACOES_COLUNAS = [
  { key: 'destino', label: 'Destino', render: (row) => <span className="area__destino">{row.destino}</span> },
  { key: 'dataIda', label: 'Ida', render: (row) => formatarData(row.dataIda) },
  { key: 'dataVolta', label: 'Volta', render: (row) => formatarData(row.dataVolta) },
  { key: 'numPassageiros', label: 'Passageiros', align: 'right' },
  { key: 'id', label: 'Protocolo', render: (row) => `#${row.id}` },
  {
    key: 'observacoes',
    label: 'Observações',
    render: (row) => (row.observacoes ? <span className="area__obs">{row.observacoes}</span> : '—'),
  },
  {
    key: 'status',
    label: 'Situação',
    align: 'right',
    render: (row) => <Badge tone={row.status.toLowerCase()}>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
  },
]

function Area() {
  const [solicitacoes, setSolicitacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const nome = getClienteNome()
  const clienteId = getClienteId()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!clienteId) {
      setCarregando(false)
      return
    }

    let ativo = true

    async function carregar() {
      try {
        const dados = await listarSolicitacoesDoCliente(clienteId)
        if (ativo) setSolicitacoes(dados)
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
  }, [clienteId])

  const sair = () => {
    encerrarSessao()
    navigate('/')
  }

  // Contagens derivadas das solicitações já carregadas (nenhuma chamada nova à API).
  const totais = useMemo(() => {
    const porStatus = (status) => solicitacoes.filter((s) => s.status === status).length
    return {
      total: solicitacoes.length,
      pendentes: porStatus('PENDENTE'),
      emAnalise: porStatus('EM_ANALISE'),
      confirmadas: porStatus('CONFIRMADA'),
    }
  }, [solicitacoes])

  return (
    <ClienteLayout
      nome={nome}
      eyebrow="Área do cliente"
      title={`Olá, ${nome ?? 'viajante'}`}
      subtitle="Acompanhe aqui as suas solicitações de reserva e peça uma nova cotação quando quiser."
      actions={
        <button type="button" className="btn btn--outline cliente__btn" onClick={sair}>
          Sair da conta
        </button>
      }
    >
      {location.state?.boasVindas && <p className="area__notice">Cadastro concluído! Sua conta já está pronta.</p>}

      <section className="area__kpis">
        <KpiCard label="Solicitações" value={totais.total} format="number" comparativo="enviadas até agora" />
        <KpiCard label="Pendentes" value={totais.pendentes} format="number" comparativo="aguardando nossa equipe" />
        <KpiCard label="Em análise" value={totais.emAnalise} format="number" comparativo="sendo cotadas agora" />
        <KpiCard label="Confirmadas" value={totais.confirmadas} format="number" comparativo="reservas fechadas" />
      </section>

      <ChartCard
        title="Nova solicitação de reserva"
        subtitle="Preencha destino, datas e número de passageiros para receber uma cotação personalizada."
      >
        <Link to="/reserva" className="btn btn--primary cliente__btn">
          Solicitar reserva
        </Link>
      </ChartCard>

      <section className="area__section">
        <div className="area__section-head">
          <h2>Minhas solicitações</h2>
          <p>Acompanhe o andamento de cada pedido de cotação e reserva.</p>
        </div>

        <ChartCard title="Solicitações de reserva" subtitle={`${totais.total} registro(s)`}>
          {!carregando && erro ? (
            <p className="area__error">{erro}</p>
          ) : (
            <DataTable
              columns={SOLICITACOES_COLUNAS}
              rows={solicitacoes}
              emptyMessage={carregando ? 'Carregando suas solicitações...' : 'Você ainda não fez nenhuma solicitação de reserva.'}
            />
          )}
        </ChartCard>
      </section>
    </ClienteLayout>
  )
}

export default Area