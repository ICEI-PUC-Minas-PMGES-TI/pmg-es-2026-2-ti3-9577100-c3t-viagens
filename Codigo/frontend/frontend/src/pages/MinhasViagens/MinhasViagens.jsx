import { useEffect, useMemo, useRef, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import {
  Aviso,
  BarraFiltro,
  CartaoAcao,
  ErroComRetry,
  EstadoVazio,
  KpiFiltro,
  ProximaViagem,
  StatusAoVivo,
  TabelaEsqueleto,
} from '../../components/Cliente/Painel/Painel'
import { listarViagensDoCliente } from '../../services/viagens'
import BotaoVoucherPdf from '../../components/Cliente/BotaoVoucherPdf/BotaoVoucherPdf'
import { listarVouchersDoCliente } from '../../services/vouchers'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { diasAte } from '../../utils/data'
import { formatCurrencyCents, formatDate } from '../../utils/format'
import { MODAL_LABEL, hoje } from '../../utils/viagem'
import './MinhasViagens.css'

/** Mesmo ritmo da Área do cliente: a lista se atualiza sozinha (ex.: voucher que acabou de ser emitido). */
const INTERVALO_ATUALIZACAO_MS = 5000
const DURACAO_AVISO_MS = 7000
const DURACAO_DESTAQUE_MS = 12000

const FILTRO_LABEL = {
  CONFIRMADA: 'Confirmadas',
  CANCELADA: 'Canceladas',
}

const MODAL_ICONE = {
  AEREO: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  RODOVIARIO: 'M4 16V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10M4 16h16M4 16v2h3v-2M17 16v2h3v-2M4 11h16M8 13h.01M16 13h.01',
  MARITIMO: 'M2 20c2 0 2-1.5 5-1.5S9 20 12 20s2-1.5 5-1.5S20 20 22 20M5 16l-2-5 9-3 9 3-2 5M12 8V3',
  OUTRO: 'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
}

/** Período da viagem: "dd/mm/aaaa" ou "dd/mm/aaaa a dd/mm/aaaa" quando há volta. */
function formatarPeriodo(viagem) {
  return viagem.dataVolta ? `${formatDate(viagem.dataIda)} a ${formatDate(viagem.dataVolta)}` : formatDate(viagem.dataIda)
}

/** Texto curto de proximidade, só para viagens confirmadas que ainda não começaram. */
function textoProximidade(viagem) {
  if (viagem.status === 'CANCELADA' || !viagem.dataIda) return null
  const dias = diasAte(viagem.dataIda)
  if (dias < 0) return null
  if (dias === 0) return 'Hoje'
  return dias === 1 ? 'Amanhã' : `Em ${dias} dias`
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
 *
 * Visual e comportamento (cartões, "ao vivo", avisos, estados) vêm de Cliente/Painel, os mesmos
 * da Área do cliente.
 */
function MinhasViagens() {
  const clienteId = getClienteId()
  const nome = getClienteNome()

  const [viagens, setViagens] = useState([])
  const [vouchers, setVouchers] = useState([])
  const [vouchersIndisponiveis, setVouchersIndisponiveis] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(null)
  const [falhaAtualizacao, setFalhaAtualizacao] = useState(false)
  const [atualizando, setAtualizando] = useState(false)
  const [recentes, setRecentes] = useState(() => new Set())
  const [avisoMudanca, setAvisoMudanca] = useState('')
  const [filtro, setFiltro] = useState(null)

  const atualizarRef = useRef(null)
  const instantaneoAnterior = useRef(null)
  const temporizadores = useRef({ aviso: null, destaque: null })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    let ativo = true

    async function buscar() {
      let falhouVouchers = false
      const [listaViagens, listaVouchers] = await Promise.all([
        listarViagensDoCliente(clienteId),
        // Os vouchers só dão o link de download; se falharem, as viagens continuam aparecendo.
        listarVouchersDoCliente(clienteId).catch(() => {
          falhouVouchers = true
          return []
        }),
      ])
      return { viagens: listaViagens ?? [], vouchers: listaVouchers ?? [], falhouVouchers }
    }

    // Compara com a leitura anterior: voucher novo ou mudança de situação viram aviso + destaque na linha.
    function registrarMudancas(dados) {
      const idsComVoucher = new Set(dados.vouchers.map((voucher) => voucher.viagemId))
      const atual = new Map(dados.viagens.map((v) => [v.id, { status: v.status, voucher: idsComVoucher.has(v.id), destino: v.destino }]))
      const anterior = instantaneoAnterior.current
      // Se a lista de vouchers falhou, não conclui nada sobre vouchers (evita aviso falso).
      if (!dados.falhouVouchers) instantaneoAnterior.current = atual
      else instantaneoAnterior.current = new Map([...atual].map(([id, item]) => [id, { ...item, voucher: anterior?.get(id)?.voucher ?? item.voucher }]))
      if (!anterior) return

      const mudancas = []
      for (const [id, item] of atual) {
        const antes = anterior.get(id)
        if (!antes) continue
        if (item.voucher && !antes.voucher && !dados.falhouVouchers) mudancas.push({ id, texto: `O voucher da viagem para ${item.destino} já está disponível.` })
        else if (item.status !== antes.status) {
          mudancas.push({ id, texto: `A viagem para ${item.destino} agora está ${item.status === 'CANCELADA' ? 'cancelada' : 'confirmada'}.` })
        }
      }
      if (mudancas.length === 0) return

      setAvisoMudanca(mudancas.length === 1 ? mudancas[0].texto : `${mudancas.length} viagens tiveram novidades.`)
      setRecentes(new Set(mudancas.map((m) => m.id)))
      clearTimeout(temporizadores.current.aviso)
      clearTimeout(temporizadores.current.destaque)
      temporizadores.current.aviso = setTimeout(() => setAvisoMudanca(''), DURACAO_AVISO_MS)
      temporizadores.current.destaque = setTimeout(() => setRecentes(new Set()), DURACAO_DESTAQUE_MS)
    }

    function aplicar(dados) {
      registrarMudancas(dados)
      setViagens((atual) => (JSON.stringify(atual) === JSON.stringify(dados.viagens) ? atual : dados.viagens))
      // Se os vouchers falharam numa atualização, mantém os que já estavam na tela.
      if (!dados.falhouVouchers) setVouchers((atual) => (JSON.stringify(atual) === JSON.stringify(dados.vouchers) ? atual : dados.vouchers))
      setVouchersIndisponiveis(dados.falhouVouchers)
      setErro('')
      setFalhaAtualizacao(false)
      setUltimaAtualizacao(Date.now())
    }

    async function carregar() {
      try {
        const dados = await buscar()
        if (ativo) aplicar(dados)
      } catch (erroCarregar) {
        if (ativo) setErro(erroCarregar.message)
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    // Falhas pontuais não derrubam a lista: continua o que está na tela e o indicador "ao vivo" avisa.
    async function atualizar({ manual = false } = {}) {
      const inicio = Date.now()
      if (manual) setAtualizando(true)
      try {
        const dados = await buscar()
        if (ativo) aplicar(dados)
      } catch {
        if (ativo) setFalhaAtualizacao(true)
      } finally {
        if (manual) {
          // Mantém o "Atualizando" visível um instante, para o clique ter resposta perceptível.
          await new Promise((resolve) => setTimeout(resolve, Math.max(0, 700 - (Date.now() - inicio))))
          if (ativo) setAtualizando(false)
        }
      }
    }

    function aoVoltarParaAba() {
      if (document.visibilityState === 'visible') atualizar()
    }

    atualizarRef.current = atualizar
    carregar()
    const intervalo = setInterval(atualizar, INTERVALO_ATUALIZACAO_MS)
    document.addEventListener('visibilitychange', aoVoltarParaAba)

    return () => {
      ativo = false
      atualizarRef.current = null
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltarParaAba)
    }
  }, [clienteId])

  useEffect(() => {
    const timers = temporizadores.current
    return () => {
      clearTimeout(timers.aviso)
      clearTimeout(timers.destaque)
    }
  }, [])

  // O backend não ordena por cliente: mais recentes (pela data de ida) primeiro.
  const linhas = useMemo(() => {
    const voucherPorViagem = new Map(vouchers.map((voucher) => [voucher.viagemId, voucher]))
    return [...viagens]
      .sort((a, b) => String(b.dataIda).localeCompare(String(a.dataIda)))
      .map((viagem) => ({ ...viagem, voucher: voucherPorViagem.get(viagem.id) ?? null }))
  }, [viagens, vouchers])

  const linhasVisiveis = useMemo(() => (filtro ? linhas.filter((l) => l.status === filtro) : linhas), [linhas, filtro])

  // Contagens e total gasto vêm das viagens já carregadas (nenhuma chamada nova à API).
  const totais = useMemo(() => {
    const ativas = viagens.filter((v) => v.status !== 'CANCELADA')
    return {
      total: viagens.length,
      confirmadas: ativas.length,
      canceladas: viagens.length - ativas.length,
      valor: Math.round(ativas.reduce((soma, v) => soma + Number(v.valor ?? 0), 0) * 100),
    }
  }, [viagens])

  // Próxima viagem: a confirmada com a data de ida mais próxima (de hoje em diante).
  const proxima = useMemo(() => {
    const limite = hoje()
    return (
      viagens
        .filter((v) => v.status !== 'CANCELADA' && v.dataIda && v.dataIda >= limite)
        .sort((a, b) => a.dataIda.localeCompare(b.dataIda))[0] ?? null
    )
  }, [viagens])

  const alternarFiltro = (status) => setFiltro((atual) => (atual === status ? null : status))
  const atualizarAgora = () => atualizarRef.current?.({ manual: true })

  const colunas = [
    {
      key: 'destino',
      label: 'Destino',
      render: (row) => (
        <span className="minhas-viagens__destino-cell">
          <span className={`minhas-viagens__modal${row.status === 'CANCELADA' ? ' is-cancelada' : ''}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d={MODAL_ICONE[row.modalTransporte] ?? MODAL_ICONE.OUTRO} />
            </svg>
          </span>
          <span className="minhas-viagens__destino">
            {row.destino}
            {recentes.has(row.id) && <span className="painel__updated">Novidade</span>}
          </span>
        </span>
      ),
    },
    {
      key: 'periodo',
      label: 'Período',
      render: (row) => {
        const proximidade = textoProximidade(row)
        return (
          <span className="minhas-viagens__periodo">
            {formatarPeriodo(row)}
            {proximidade && <span className="minhas-viagens__chip">{proximidade}</span>}
          </span>
        )
      },
    },
    {
      key: 'transporte',
      label: 'Transporte',
      render: (row) => (
        <span>
          {MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte} · {row.companhia}
        </span>
      ),
    },
    {
      key: 'valor',
      label: 'Valor',
      align: 'right',
      render: (row) => (
        <span className={row.status === 'CANCELADA' ? 'minhas-viagens__valor is-cancelada' : 'minhas-viagens__valor'}>
          {formatCurrencyCents(row.valor)}
        </span>
      ),
    },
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
          return vouchersIndisponiveis ? (
            <span className="minhas-viagens__preparo">Indisponível no momento</span>
          ) : (
            <span className="minhas-viagens__preparo">
              <i className="painel__pulse" aria-hidden="true" />
              Em preparação
            </span>
          )
        }
        return <BotaoVoucherPdf voucher={row.voucher} viagem={row} passageiro={nome} />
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
      {avisoMudanca && <Aviso mensagem={avisoMudanca} onClose={() => setAvisoMudanca('')} />}

      <section className="painel__kpis" aria-label="Resumo das viagens">
        <KpiFiltro
          indice={0}
          tom="total"
          icone="aviao"
          label="Viagens"
          valor={totais.total}
          total={totais.total}
          comparativo="registradas pela agência"
          ativo={filtro === null}
          onClick={() => setFiltro(null)}
        />
        <KpiFiltro
          indice={1}
          tom="confirmada"
          label="Confirmadas"
          valor={totais.confirmadas}
          total={totais.total}
          comparativo="reservas ativas"
          ativo={filtro === 'CONFIRMADA'}
          onClick={() => alternarFiltro('CONFIRMADA')}
        />
        <KpiFiltro
          indice={2}
          tom="cancelada"
          label="Canceladas"
          valor={totais.canceladas}
          total={totais.total}
          comparativo="reservas canceladas"
          ativo={filtro === 'CANCELADA'}
          onClick={() => alternarFiltro('CANCELADA')}
        />
        <KpiFiltro
          indice={3}
          tom="valor"
          label="Total em viagens"
          valor={totais.valor}
          formatar={(centavos) => formatCurrencyCents(centavos / 100)}
          comparativo="soma das viagens confirmadas"
        />
      </section>
      <p className="painel__tip">
        Dica: clique em um cartão para filtrar a lista. O voucher fica disponível nas viagens confirmadas assim que a agência o emite.
      </p>

      <div className={`painel__hero${proxima ? ' has-next' : ''}`}>
        {proxima && (
          <ProximaViagem
            eyebrow="Próxima viagem"
            titulo={proxima.destino}
            detalhe={`${formatarPeriodo(proxima)} · ${MODAL_LABEL[proxima.modalTransporte] ?? proxima.modalTransporte} · ${proxima.companhia}`}
            status="CONFIRMADA"
            dias={diasAte(proxima.dataIda)}
          />
        )}
        <CartaoAcao
          titulo="Quer planejar outra viagem?"
          texto="Peça uma nova cotação e nossa equipe prepara as melhores opções para você."
          rotulo="Solicitar reserva"
          to="/reserva"
        />
      </div>

      <section className="painel__section painel-reveal" style={{ '--i': 6 }}>
        <div className="painel__section-head">
          <h2>Histórico de viagens</h2>
          <p>Todas as viagens registradas para você, da mais recente para a mais antiga.</p>
        </div>

        <ChartCard
          title="Viagens"
          subtitle={filtro ? `${linhasVisiveis.length} de ${totais.total} viagem(ns)` : `${totais.total} viagem(ns)`}
          legend={
            <StatusAoVivo
              ultimaAtualizacao={ultimaAtualizacao}
              falha={falhaAtualizacao}
              atualizando={atualizando}
              onAtualizar={atualizarAgora}
            />
          }
        >
          {filtro && <BarraFiltro rotulo={FILTRO_LABEL[filtro]} onLimpar={() => setFiltro(null)} />}

          {carregando ? (
            <TabelaEsqueleto texto="Carregando suas viagens..." />
          ) : erro ? (
            <ErroComRetry mensagem={`Não foi possível carregar as suas viagens: ${erro}`} onRetry={atualizarAgora} tentando={atualizando} />
          ) : linhasVisiveis.length === 0 ? (
            filtro ? (
              <EstadoVazio mensagem={`Nenhuma viagem com a situação “${FILTRO_LABEL[filtro]}”.`}>
                <button type="button" className="btn btn--outline cliente__btn" onClick={() => setFiltro(null)}>
                  Ver todas as viagens
                </button>
              </EstadoVazio>
            ) : (
              <EstadoVazio mensagem="Você ainda não tem viagens cadastradas. Quando a agência registrar uma viagem para você, ela aparece aqui." />
            )
          ) : (
            <div className="painel__table">
              <DataTable columns={colunas} rows={linhasVisiveis} />
            </div>
          )}
        </ChartCard>
      </section>
    </ClienteLayout>
  )
}

export default MinhasViagens