import { useEffect, useMemo, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import { listarViagensDoCliente } from '../../services/viagens'
import { listarVouchersDoCliente, urlDocumentoVoucher } from '../../services/vouchers'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { formatCurrencyCents, formatDate } from '../../utils/format'
import { MODAL_LABEL } from '../../utils/viagem'
import './MinhasViagens.css'

/** Período da viagem: "dd/mm/aaaa" ou "dd/mm/aaaa a dd/mm/aaaa" quando há volta. */
function formatarPeriodo(viagem) {
  return viagem.dataVolta ? `${formatDate(viagem.dataIda)} a ${formatDate(viagem.dataVolta)}` : formatDate(viagem.dataIda)
}

/**
 * Área do cliente: viagens que a agência cadastrou para o cliente logado (UC03). É só consulta.
 *
 * Antes não havia esta tela: o painel do cliente (/area) lista as SOLICITAÇÕES de reserva, que
 * são outra coisa, e uma viagem cadastrada pelo atendente não aparecia em lugar nenhum.
 *
 * Não mostra o fornecedor (dado interno da agência) nem status de voo (RNF1): "Situação" é só
 * a da reserva (confirmada ou cancelada). O link do voucher aparece quando a viagem tem voucher
 * e não foi cancelada; se a emissão do voucher falhou, a viagem continua listada sem o link.
 */
function MinhasViagens() {
  const clienteId = getClienteId()
  const nome = getClienteNome()

  const [viagens, setViagens] = useState([])
  const [vouchers, setVouchers] = useState([])
  const [vouchersIndisponiveis, setVouchersIndisponiveis] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        let falhouVouchers = false
        const [listaViagens, listaVouchers] = await Promise.all([
          listarViagensDoCliente(clienteId),
          // Os vouchers só dão o link de download; se falharem, as viagens continuam aparecendo.
          listarVouchersDoCliente(clienteId).catch(() => {
            falhouVouchers = true
            return []
          }),
        ])
        if (ativo) {
          setViagens(listaViagens ?? [])
          setVouchers(listaVouchers ?? [])
          setVouchersIndisponiveis(falhouVouchers)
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
  }, [clienteId])

  // O backend não ordena por cliente: mais recentes (pela data de ida) primeiro.
  const linhas = useMemo(() => {
    const voucherPorViagem = new Map(vouchers.map((voucher) => [voucher.viagemId, voucher]))
    return [...viagens]
      .sort((a, b) => String(b.dataIda).localeCompare(String(a.dataIda)))
      .map((viagem) => ({ ...viagem, voucher: voucherPorViagem.get(viagem.id) ?? null }))
  }, [viagens, vouchers])

  const colunas = [
    { key: 'destino', label: 'Destino', render: (row) => <span className="minhas-viagens__destino">{row.destino}</span> },
    { key: 'periodo', label: 'Período', render: (row) => formatarPeriodo(row) },
    {
      key: 'transporte',
      label: 'Transporte',
      render: (row) => (
        <span>
          {MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte} · {row.companhia}
        </span>
      ),
    },
    { key: 'valor', label: 'Valor', align: 'right', render: (row) => formatCurrencyCents(row.valor) },
    {
      key: 'situacao',
      label: 'Situação',
      render: (row) =>
        row.status === 'CANCELADA' ? (
          <Badge tone="cancelada">Cancelada</Badge>
        ) : (
          <Badge tone="confirmada">Confirmada</Badge>
        ),
    },
    {
      key: 'voucher',
      label: 'Voucher',
      align: 'right',
      render: (row) => {
        if (row.status === 'CANCELADA') return '—'
        if (!row.voucher) {
          // Se a lista de vouchers falhou, não dá para dizer que o voucher está "em preparação".
          return (
            <span className="minhas-viagens__preparo">{vouchersIndisponiveis ? 'Indisponível no momento' : 'Em preparação'}</span>
          )
        }
        return (
          <a
            className="minhas-viagens__baixar"
            href={urlDocumentoVoucher(row.voucher.id, clienteId)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Baixar voucher
          </a>
        )
      },
    },
  ]

  return (
    <ClienteLayout
      nome={nome}
      activeKey="viagens"
      eyebrow="Área do cliente"
      title="Minhas viagens"
      subtitle="Veja as viagens que a agência registrou para você e baixe os vouchers."
    >
      {erro && <p className="minhas-viagens__error">Não foi possível carregar as suas viagens: {erro}</p>}

      <ChartCard title="Viagens" subtitle={`${linhas.length} viagem(ns)`}>
        <DataTable
          columns={colunas}
          rows={linhas}
          emptyMessage={
            carregando
              ? 'Carregando suas viagens...'
              : erro
                ? 'Não foi possível listar as suas viagens.'
                : 'Você ainda não tem viagens cadastradas. Quando a agência registrar uma viagem para você, ela aparece aqui.'
          }
        />
      </ChartCard>
    </ClienteLayout>
  )
}

export default MinhasViagens
