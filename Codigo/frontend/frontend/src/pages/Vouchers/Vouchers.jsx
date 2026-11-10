import { useEffect, useMemo, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import BotaoVoucherPdf from '../../components/Cliente/BotaoVoucherPdf/BotaoVoucherPdf'
import { Acoes, CelulaAvatar, CelulaIcone } from '../../components/Cliente/ListaCelulas/ListaCelulas'
import { listarVouchersDoCliente } from '../../services/vouchers'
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
 * (GET /api/viagens?clienteId=) pelo viagemId. O download é um PDF gerado no navegador
 * (BotaoVoucherPdf) com os dados do voucher e da viagem. Voucher de viagem cancelada não tem
 * download, por isso o botão some.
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

  // Mesma estrutura da lista de vouchers do admin: Código, Destino, datas, Situação e Ações por último.
  const colunas = [
    {
      key: 'codigo',
      label: 'Código',
      render: (row) => (
        <CelulaIcone icone="ticket">
          <span className="vouchers__codigo">{row.codigo}</span>
        </CelulaIcone>
      ),
    },
    {
      key: 'destino',
      label: 'Destino',
      render: (row) => (
        <CelulaAvatar icone="pin" tom="verde">
          {row.viagem?.destino ?? `Viagem #${row.viagemId}`}
        </CelulaAvatar>
      ),
    },
    {
      key: 'periodo',
      label: 'Período',
      render: (row) => <CelulaIcone icone="calendario">{formatarPeriodo(row.viagem)}</CelulaIcone>,
    },
    { key: 'geradoEm', label: 'Emitido em', render: (row) => formatDateTime(row.geradoEm) },
    {
      key: 'situacao',
      label: 'Situação',
      render: (row) =>
        row.viagem?.status === 'CANCELADA' ? (
          <Badge tone="cancelada">Viagem cancelada</Badge>
        ) : (
          <span className="vouchers__situacao">
            <Badge tone="confirmada">Disponível</Badge>
            {row.statusEnvio === 'ENVIADO' && row.enviadoEm && (
              <span className="vouchers__enviado">Enviado por e-mail em {formatDateTime(row.enviadoEm)}</span>
            )}
          </span>
        ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => {
        if (row.viagem?.status === 'CANCELADA') return <span title="Viagem cancelada">Indisponível</span>
        return (
          <Acoes>
            <BotaoVoucherPdf voucher={row} viagem={row.viagem} passageiro={nome} />
          </Acoes>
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

      <ChartCard title="Vouchers emitidos" subtitle={`${linhas.length} voucher(s) na lista`}>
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