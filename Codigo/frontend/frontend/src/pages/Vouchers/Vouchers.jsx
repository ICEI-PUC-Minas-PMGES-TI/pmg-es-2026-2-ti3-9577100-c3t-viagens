import { useEffect, useMemo, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import { listarVouchersDoCliente, urlDocumentoVoucher } from '../../services/vouchers'
import { listarViagensDoCliente } from '../../services/viagens'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { formatDate, formatDateTime } from '../../utils/format'
import './Vouchers.css'

/** Período da viagem: "dd/mm/aaaa" ou "dd/mm/aaaa a dd/mm/aaaa" quando há volta. */
function formatarPeriodo(viagem) {
  if (!viagem) return '—'
  return viagem.dataVolta ? `${formatDate(viagem.dataIda)} a ${formatDate(viagem.dataVolta)}` : formatDate(viagem.dataIda)
}

/**
 * Área do cliente: vouchers das viagens do cliente logado (UC06 / UC07). O cliente só vê
 * se o voucher está disponível; a situação do envio por e-mail é assunto da agência e não
 * aparece aqui, e nenhum status de voo é exibido (RNF1).
 *
 * O voucher da API não traz destino nem datas, então cruzamos com as viagens do cliente
 * (GET /api/viagens?clienteId=) pelo viagemId. O download é um link para o backend: o
 * documento é um HTML anexo. Voucher de viagem cancelada não tem download (o backend
 * responde 400), por isso o link some.
 */
function Vouchers() {
  const clienteId = getClienteId()
  const nome = getClienteNome()

  const [vouchers, setVouchers] = useState([])
  const [viagens, setViagens] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const [listaVouchers, listaViagens] = await Promise.all([
          listarVouchersDoCliente(clienteId),
          // As viagens só dão destino e datas; se falharem, os vouchers aparecem como "Viagem #id".
          listarViagensDoCliente(clienteId).catch(() => []),
        ])
        if (ativo) {
          setVouchers(listaVouchers ?? [])
          setViagens(listaViagens ?? [])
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

  const linhas = useMemo(() => {
    const viagemPorId = new Map(viagens.map((viagem) => [viagem.id, viagem]))
    return vouchers.map((voucher) => ({ ...voucher, viagem: viagemPorId.get(voucher.viagemId) ?? null }))
  }, [vouchers, viagens])

  const colunas = [
    { key: 'codigo', label: 'Código', render: (row) => <span className="vouchers__codigo">{row.codigo}</span> },
    {
      key: 'destino',
      label: 'Destino',
      render: (row) => <span className="vouchers__destino">{row.viagem?.destino ?? `Viagem #${row.viagemId}`}</span>,
    },
    { key: 'periodo', label: 'Período', render: (row) => formatarPeriodo(row.viagem) },
    { key: 'geradoEm', label: 'Emitido em', render: (row) => formatDateTime(row.geradoEm) },
    {
      key: 'acoes',
      label: 'Voucher',
      align: 'right',
      render: (row) => {
        if (row.viagem?.status === 'CANCELADA') {
          return (
            <span className="vouchers__indisponivel">
              <Badge tone="cancelada">Viagem cancelada</Badge>
            </span>
          )
        }
        return (
          <div className="vouchers__acao">
            <a
              className="vouchers__baixar"
              href={urlDocumentoVoucher(row.id, clienteId)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Baixar voucher
            </a>
            {row.statusEnvio === 'ENVIADO' && row.enviadoEm && (
              <span className="vouchers__enviado">Enviado por e-mail em {formatDateTime(row.enviadoEm)}</span>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <ClienteLayout
      nome={nome}
      activeKey="vouchers"
      eyebrow="Área do cliente"
      title="Meus vouchers"
      subtitle="Baixe aqui os vouchers das suas viagens confirmadas pela agência."
    >
      {erro && <p className="vouchers__error">Não foi possível carregar os seus vouchers: {erro}</p>}

      <ChartCard title="Vouchers" subtitle={`${linhas.length} voucher(s)`}>
        <DataTable
          columns={colunas}
          rows={linhas}
          emptyMessage={
            carregando
              ? 'Carregando...'
              : 'Você ainda não tem vouchers. Eles aparecem aqui assim que a agência confirma a sua viagem.'
          }
        />
      </ChartCard>
    </ClienteLayout>
  )
}

export default Vouchers
