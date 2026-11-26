import { useEffect, useMemo, useRef, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import BotaoVoucherPdf from '../../components/Cliente/BotaoVoucherPdf/BotaoVoucherPdf'
import { EstadoVazio, TabelaEsqueleto } from '../../components/Cliente/Painel/Painel'
import { listarVouchersDoCliente } from '../../services/vouchers'
import { listarViagensDoCliente } from '../../services/viagens'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { diasAte } from '../../utils/data'
import { formatDateTime } from '../../utils/format'
import { MODAL_LABEL } from '../../utils/viagem'
import './Vouchers.css'

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']

/** "2026-12-08" -> { dia: '08', mes: 'DEZ', ano: '2026' } (sem passar por Date: evita erro de fuso). */
function partesDaData(iso) {
  if (!iso) return null
  const [ano, mes, dia] = iso.split('-')
  return { dia, mes: MESES[Number(mes) - 1] ?? '', ano }
}

/** Texto curto de proximidade do embarque. */
function situacaoDoEmbarque(viagem) {
  if (!viagem?.dataIda) return null
  const dias = diasAte(viagem.dataIda)
  if (dias < 0) return { texto: 'Viagem realizada', tom: 'passado' }
  if (dias === 0) return { texto: 'Embarque hoje', tom: 'breve' }
  if (dias === 1) return { texto: 'Embarque amanhã', tom: 'breve' }
  return { texto: `Embarque em ${dias} dias`, tom: dias <= 30 ? 'breve' : 'futuro' }
}

/**
 * Código de barras decorativo, gerado do próprio código do voucher: o mesmo voucher
 * sempre desenha as mesmas barras, e vouchers diferentes desenham barras diferentes.
 */
function CodigoDeBarras({ codigo }) {
  const barras = useMemo(() => {
    const resultado = []
    let x = 0
    const texto = `${codigo}`.padEnd(14, '0')
    for (let i = 0; i < texto.length * 2; i += 1) {
      const c = texto.charCodeAt(i % texto.length) + i * 7
      const largura = (c % 3) + 1
      if (i % 2 === 0) resultado.push({ x, largura })
      x += largura + 1
    }
    return { itens: resultado, total: x }
  }, [codigo])

  return (
    <svg
      className="bp__barcode"
      viewBox={`0 0 ${barras.total} 40`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {barras.itens.map((barra) => (
        <rect key={barra.x} x={barra.x} y="0" width={barra.largura} height="40" fill="currentColor" />
      ))}
    </svg>
  )
}

function Aviao() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
    </svg>
  )
}

/**
 * Cartão de embarque de um voucher. Inclina de leve conforme o mouse (e ganha um brilho
 * holográfico) em telas com ponteiro; com "reduzir movimento" fica parado.
 */
function CartaoEmbarque({ voucher, indice, passageiro }) {
  const ref = useRef(null)
  const viagem = voucher.viagem
  const cancelada = viagem?.status === 'CANCELADA'
  const ida = partesDaData(viagem?.dataIda)
  const volta = partesDaData(viagem?.dataVolta)
  const situacao = cancelada ? null : situacaoDoEmbarque(viagem)
  const modal = viagem?.modalTransporte ? (MODAL_LABEL[viagem.modalTransporte] ?? viagem.modalTransporte) : null

  function aoMover(evento) {
    const no = ref.current
    if (!no || evento.pointerType === 'touch') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const caixa = no.getBoundingClientRect()
    const x = (evento.clientX - caixa.left) / caixa.width
    const y = (evento.clientY - caixa.top) / caixa.height
    no.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
    no.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
    no.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`)
    no.style.setProperty('--rx', `${((0.5 - y) * 5).toFixed(2)}deg`)
  }

  function aoSair() {
    const no = ref.current
    if (!no) return
    no.style.setProperty('--ry', '0deg')
    no.style.setProperty('--rx', '0deg')
  }

  return (
    <article
      ref={ref}
      className={`bp${cancelada ? ' is-cancelada' : ''}`}
      style={{ '--i': indice }}
      onPointerMove={aoMover}
      onPointerLeave={aoSair}
      aria-label={`Voucher ${voucher.codigo} para ${viagem?.destino ?? `viagem ${voucher.viagemId}`}`}
    >
      <div className="bp__shape">
        <div className="bp__main">
          <header className="bp__head">
            <span className="bp__brand">
              <Aviao />
              C3T Viagens
            </span>
            <span className="bp__kind">Cartão de embarque{modal ? ` · ${modal}` : ''}</span>
          </header>

          <div className="bp__dest">
            <small>Destino</small>
            <h3>{viagem?.destino ?? `Viagem #${voucher.viagemId}`}</h3>
          </div>

          <div className="bp__legs">
            <div className="bp__leg">
              <small>Ida</small>
              {ida ? (
                <strong>
                  {ida.dia}
                  <span>{ida.mes}</span>
                </strong>
              ) : (
                <strong>—</strong>
              )}
              {ida && <em>{ida.ano}</em>}
            </div>

            <div className="bp__flight" aria-hidden="true">
              <i className="bp__dash" />
              <span className="bp__plane">
                <Aviao />
              </span>
            </div>

            <div className="bp__leg bp__leg--end">
              <small>Volta</small>
              {volta ? (
                <strong>
                  {volta.dia}
                  <span>{volta.mes}</span>
                </strong>
              ) : (
                <strong>—</strong>
              )}
              {volta ? <em>{volta.ano}</em> : <em>só ida</em>}
            </div>
          </div>

          <dl className="bp__meta">
            <div>
              <dt>Passageiro</dt>
              <dd>{passageiro || 'Viajante'}</dd>
            </div>
            <div>
              <dt>Emitido em</dt>
              <dd>{formatDateTime(voucher.geradoEm)}</dd>
            </div>
            {viagem?.companhia && (
              <div>
                <dt>Companhia</dt>
                <dd>{viagem.companhia}</dd>
              </div>
            )}
          </dl>

          <span className="bp__sheen" aria-hidden="true" />
          {cancelada && (
            <span className="bp__stamp" aria-hidden="true">
              Cancelado
            </span>
          )}
        </div>

        <aside className="bp__stub">
          <span className="bp__stub-label">Código do voucher</span>
          <strong className="bp__code">{voucher.codigo}</strong>
          <CodigoDeBarras codigo={voucher.codigo} />

          {cancelada ? (
            <span className="bp__status bp__status--cancelada">Viagem cancelada</span>
          ) : (
            <>
              <span className={`bp__status bp__status--${situacao?.tom ?? 'futuro'}`}>
                <i aria-hidden="true" />
                {situacao?.texto ?? 'Disponível'}
              </span>
              <div className="bp__download">
                <BotaoVoucherPdf voucher={voucher} viagem={viagem} passageiro={passageiro} />
              </div>
              {voucher.statusEnvio === 'ENVIADO' && voucher.enviadoEm && (
                <span className="bp__sent">Enviado por e-mail em {formatDateTime(voucher.enviadoEm)}</span>
              )}
            </>
          )}
        </aside>

      </div>
    </article>
  )
}

/**
 * Área do cliente: vouchers das viagens do cliente logado (UC06 / UC07). O cliente só vê
 * se o voucher está disponível; a situação do envio por e-mail é assunto da agência e não
 * aparece aqui, e nenhum status de voo é exibido (RNF1).
 *
 * O voucher da API não traz destino nem datas, então cruzamos com as viagens do cliente
 * (GET /api/viagens?clienteId=) pelo viagemId. O download é um PDF gerado no navegador
 * (BotaoVoucherPdf). Voucher de viagem cancelada não tem download, por isso o botão some.
 *
 * Visual: cada voucher é um cartão de embarque (corpo + canhoto destacável).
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

  // Disponíveis primeiro (mais recentes no topo); cancelados vão para o fim da carteira.
  const linhas = useMemo(() => {
    const viagemPorId = new Map(viagens.map((viagem) => [viagem.id, viagem]))
    return vouchers
      .map((voucher) => ({ ...voucher, viagem: viagemPorId.get(voucher.viagemId) ?? null }))
      .sort((a, b) => {
        const canceladaA = a.viagem?.status === 'CANCELADA' ? 1 : 0
        const canceladaB = b.viagem?.status === 'CANCELADA' ? 1 : 0
        if (canceladaA !== canceladaB) return canceladaA - canceladaB
        return String(b.geradoEm).localeCompare(String(a.geradoEm))
      })
  }, [vouchers, viagens])

  const disponiveis = linhas.filter((l) => l.viagem?.status !== 'CANCELADA').length

  return (
    <ClienteLayout
      nome={nome}
      activeKey="vouchers"
      eyebrow="Área do cliente"
      title="Meus vouchers"
      subtitle="Sua carteira de embarque: baixe o voucher de cada viagem confirmada pela agência."
    >
      {erro && <p className="vouchers__error">Não foi possível carregar os seus vouchers: {erro}</p>}

      <section className="vouchers" aria-label="Carteira de vouchers">
        <div className="vouchers__head">
          <div>
            <h2>Carteira de embarque</h2>
            <p>
              {carregando
                ? 'Buscando seus vouchers…'
                : linhas.length === 0
                  ? 'Nenhum voucher emitido até agora.'
                  : `${disponiveis} disponível(is) para baixar · ${linhas.length} no total`}
            </p>
          </div>
          {!carregando && linhas.length > 0 && (
            <span className="vouchers__badge" aria-hidden="true">
              {String(disponiveis).padStart(2, '0')}
              <small>prontos</small>
            </span>
          )}
        </div>

        {carregando ? (
          <TabelaEsqueleto texto="Carregando seus vouchers..." />
        ) : linhas.length === 0 ? (
          <EstadoVazio mensagem="Você ainda não tem vouchers. Eles aparecem aqui assim que a agência confirma a sua viagem." />
        ) : (
          <div className="vouchers__lista">
            {linhas.map((voucher, indice) => (
              <CartaoEmbarque key={voucher.id ?? voucher.codigo} voucher={voucher} indice={indice} passageiro={nome} />
            ))}
          </div>
        )}
      </section>
    </ClienteLayout>
  )
}

export default Vouchers
