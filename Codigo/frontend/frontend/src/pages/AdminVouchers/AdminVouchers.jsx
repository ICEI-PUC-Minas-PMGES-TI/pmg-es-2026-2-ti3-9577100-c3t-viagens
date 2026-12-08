import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import BotaoVoucherPdf from '../../components/Cliente/BotaoVoucherPdf/BotaoVoucherPdf'
import { listarClientes } from '../../services/clientes'
import { listarViagens } from '../../services/viagens'
import { emitirVoucher, listarVouchersPorStatus } from '../../services/vouchers'
import { formatDateTime } from '../../utils/format'
import './AdminVouchers.css'

const STATUS_ENVIO = ['PENDENTE', 'ENVIADO', 'FALHA']

/**
 * Situação do envio em linguagem do atendente. FALHA sem nenhuma tentativa significa que o
 * canal de e-mail ainda não está configurado (o backend não gasta tentativa nesse caso): não
 * é um erro de operação, e o voucher segue disponível para download pelo cliente.
 */
function situacaoDoEnvio(voucher) {
  if (voucher.statusEnvio === 'ENVIADO') return { tone: 'confirmada', texto: 'Enviado', dica: '' }
  if (voucher.statusEnvio === 'PENDENTE') return { tone: 'pendente', texto: 'Pendente', dica: '' }
  if (voucher.tentativas === 0) {
    return { tone: 'media', texto: 'Não enviado', dica: 'O envio por e-mail ainda não está configurado.' }
  }
  return { tone: 'alta', texto: `Falha no envio (${voucher.tentativas})`, dica: 'O envio por e-mail falhou.' }
}

/**
 * Tela do atendente para acompanhar os vouchers (UC06). O voucher é emitido automaticamente
 * quando a viagem é cadastrada; aqui dá para ver a situação do envio e emitir o
 * voucher de uma viagem que ainda não tem (por exemplo, viagens antigas).
 *
 * O backend exige um filtro de situação para listar, então carregamos as três situações e
 * juntamos. O voucher da API não traz cliente nem destino: cruzamos com as viagens e os
 * clientes pelo viagemId. O PDF do voucher é gerado no navegador (BotaoVoucherPdf) com os dados
 * da viagem e o nome do cliente, então o atendente também pode baixá-lo aqui. Voucher de viagem
 * cancelada não tem download, por isso o botão some.
 */
function AdminVouchers() {
  const [vouchers, setVouchers] = useState([])
  const [viagens, setViagens] = useState([])
  const [clientes, setClientes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [filtro, setFiltro] = useState('TODOS')
  const [aviso, setAviso] = useState('')

  const [emitindo, setEmitindo] = useState(false)
  const [viagemSelecionada, setViagemSelecionada] = useState('')
  const [enviandoEmissao, setEnviandoEmissao] = useState(false)
  const [erroEmissao, setErroEmissao] = useState('')
  const [confirmandoEmissao, setConfirmandoEmissao] = useState(false)

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const [porStatus, listaViagens, listaClientes] = await Promise.all([
          Promise.all(STATUS_ENVIO.map((status) => listarVouchersPorStatus(status))),
          listarViagens(),
          // Os clientes só servem para mostrar o nome; se falhar, cai em "Cliente #id".
          listarClientes().catch(() => []),
        ])
        if (!ativo) return
        const todos = porStatus.flat().filter(Boolean)
        todos.sort((a, b) => String(b.geradoEm).localeCompare(String(a.geradoEm)))
        setVouchers(todos)
        setViagens(listaViagens ?? [])
        setClientes(listaClientes ?? [])
        setErro('')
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
  }, [recarga])

  const viagemPorId = useMemo(() => new Map(viagens.map((viagem) => [viagem.id, viagem])), [viagens])
  const nomePorClienteId = useMemo(() => new Map(clientes.map((cliente) => [cliente.id, cliente.nome])), [clientes])

  const linhas = useMemo(
    () =>
      vouchers.map((voucher) => {
        const viagem = viagemPorId.get(voucher.viagemId) ?? null
        return {
          ...voucher,
          viagem,
          cliente: viagem ? (nomePorClienteId.get(viagem.clienteId) ?? `Cliente #${viagem.clienteId}`) : '—',
        }
      }),
    [vouchers, viagemPorId, nomePorClienteId],
  )

  const visiveis = useMemo(
    () => (filtro === 'TODOS' ? linhas : linhas.filter((voucher) => voucher.statusEnvio === filtro)),
    [linhas, filtro],
  )

  const contagem = (status) => vouchers.filter((voucher) => voucher.statusEnvio === status).length
  const filtros = [
    { key: 'TODOS', label: `Todos (${vouchers.length})` },
    { key: 'PENDENTE', label: `Pendentes (${contagem('PENDENTE')})` },
    { key: 'ENVIADO', label: `Enviados (${contagem('ENVIADO')})` },
    { key: 'FALHA', label: `Não enviados (${contagem('FALHA')})` },
  ]

  // Viagens que podem receber voucher: confirmadas e sem voucher ainda.
  const viagensSemVoucher = useMemo(() => {
    const comVoucher = new Set(vouchers.map((voucher) => voucher.viagemId))
    return viagens.filter((viagem) => viagem.status !== 'CANCELADA' && !comVoucher.has(viagem.id))
  }, [viagens, vouchers])

  function abrirEmissao() {
    setViagemSelecionada('')
    setErroEmissao('')
    setEmitindo(true)
  }

  function pedirConfirmacaoEmissao() {
    if (!viagemSelecionada) {
      setErroEmissao('Selecione a viagem.')
      return
    }
    setErroEmissao('')
    setConfirmandoEmissao(true)
  }

  async function confirmarEmissao() {
    setConfirmandoEmissao(false)
    setEnviandoEmissao(true)
    setErroEmissao('')
    try {
      const voucher = await emitirVoucher(Number(viagemSelecionada))
      setEmitindo(false)
      setAviso(`Voucher ${voucher.codigo} emitido.`)
      setRecarga((n) => n + 1)
    } catch (erroEmitir) {
      setErroEmissao(erroEmitir.message)
    } finally {
      setEnviandoEmissao(false)
    }
  }

  const colunas = [
    { key: 'codigo', label: 'Código', render: (row) => <span className="admin-vouchers__codigo">{row.codigo}</span> },
    { key: 'cliente', label: 'Cliente' },
    { key: 'destino', label: 'Destino', render: (row) => row.viagem?.destino ?? `Viagem #${row.viagemId}` },
    { key: 'geradoEm', label: 'Emitido em', render: (row) => formatDateTime(row.geradoEm) },
    {
      key: 'situacao',
      label: 'Envio',
      render: (row) => {
        const situacao = situacaoDoEnvio(row)
        return (
          <span title={situacao.dica || undefined}>
            <Badge tone={situacao.tone}>{situacao.texto}</Badge>
          </span>
        )
      },
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => {
        const cancelada = row.viagem?.status === 'CANCELADA'
        return (
          <div className="admin-vouchers__row-actions">
            {!cancelada && <BotaoVoucherPdf voucher={row} viagem={row.viagem} passageiro={row.cliente} />}
          </div>
        )
      },
    },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Reservas"
      title="Vouchers"
      subtitle="Acompanhe os vouchers emitidos para as viagens e baixe o PDF de cada um."
      actions={
        <div className="admin-vouchers__actions">
          <div className="admin-toggle" role="group" aria-label="Filtrar por situação do envio">
            {filtros.map((f) => (
              <button key={f.key} type="button" className={f.key === filtro ? 'is-active' : ''} onClick={() => setFiltro(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn--primary" onClick={abrirEmissao}>
            Emitir voucher
          </button>
        </div>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar os vouchers: {erro}</p>}
      {aviso && <SuccessModal title="Voucher" message={aviso} onClose={() => setAviso('')} />}

      <ChartCard title="Vouchers emitidos" subtitle={`${visiveis.length} voucher(s) na lista`}>
        <DataTable
          columns={colunas}
          rows={visiveis}
          emptyMessage={carregando ? 'Carregando...' : 'Nenhum voucher nesta situação.'}
        />
      </ChartCard>

      {emitindo && (
        <Modal
          title="Emitir voucher"
          onClose={() => !enviandoEmissao && setEmitindo(false)}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={() => setEmitindo(false)} disabled={enviandoEmissao}>
                Cancelar
              </button>
              <button type="button" className="btn btn--primary" onClick={pedirConfirmacaoEmissao} disabled={enviandoEmissao}>
                {enviandoEmissao ? 'Emitindo...' : 'Emitir voucher'}
              </button>
            </>
          }
        >
          <div className="admin-vouchers__field">
            <label htmlFor="voucher-viagem">Viagem</label>
            <select
              id="voucher-viagem"
              value={viagemSelecionada}
              onChange={(event) => setViagemSelecionada(event.target.value)}
              aria-invalid={Boolean(erroEmissao)}
            >
              <option value="">Selecione a viagem</option>
              {viagensSemVoucher.map((viagem) => (
                <option key={viagem.id} value={viagem.id}>
                  {`#${viagem.id} · ${viagem.destino} · ${nomePorClienteId.get(viagem.clienteId) ?? `Cliente #${viagem.clienteId}`}`}
                </option>
              ))}
            </select>
            {viagensSemVoucher.length === 0 && (
              <span className="admin-vouchers__hint">Todas as viagens confirmadas já têm voucher.</span>
            )}
          </div>
          {erroEmissao && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }} role="alert">
              {erroEmissao}
            </p>
          )}
        </Modal>
      )}

      {confirmandoEmissao && (
        <ConfirmModal
          title="Emitir voucher"
          confirmLabel="Emitir voucher"
          onConfirm={confirmarEmissao}
          onCancel={() => setConfirmandoEmissao(false)}
          message={
            <>
              Deseja emitir o voucher da viagem{' '}
              <strong>
                {(() => {
                  const viagem = viagemPorId.get(Number(viagemSelecionada))
                  return viagem ? `#${viagem.id} · ${viagem.destino}` : `#${viagemSelecionada}`
                })()}
              </strong>
              ?
            </>
          }
        />
      )}
    </AdminLayout>
  )
}

export default AdminVouchers