import { useEffect, useState } from 'react'
import { useSpotlight } from '../../../hooks/useSpotlight'
import { formatNumber } from '../../../utils/format'
import { Contagem } from '../Painel/Painel'
import './AnelKpi.css'

/*
 * Cartão de indicador com anel de progresso. Continua sendo um filtro da lista (botão com
 * aria-pressed), igual ao KpiFiltro das outras telas do cliente, mas mostra visualmente
 * quanto cada situação representa do total. No cartão "Solicitações" o anel é segmentado
 * (pendentes, em análise, confirmadas e canceladas).
 */

const RAIO = 34
const CIRCUNFERENCIA = 2 * Math.PI * RAIO

const ICONES = {
  total: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  pendente: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  analise: 'M21 21l-4.3-4.3M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z',
  confirmada: 'M5 13l4 4L19 7',
}

/** Transforma as partes (valor + cor) em arcos do anel, com uma pequena folga entre eles. */
function montarArcos(segmentos, total) {
  if (!total) return []
  const visiveis = segmentos.filter((s) => s.valor > 0)
  const folga = visiveis.length > 1 ? 3 : 0
  let inicio = 0
  return visiveis.map((segmento) => {
    const tamanho = (segmento.valor / total) * CIRCUNFERENCIA
    const arco = { cor: segmento.cor, inicio, tamanho: Math.max(0.5, tamanho - folga) }
    inicio += tamanho
    return arco
  })
}

function AnelKpi({ indice, tom, label, valor, total, comparativo, ativo, onClick, segmentos, cor }) {
  const aoMover = useSpotlight()
  // O anel "se desenha" depois da montagem (transição do traço de 0 até o valor).
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    const quadro = requestAnimationFrame(() => setPronto(true))
    return () => cancelAnimationFrame(quadro)
  }, [])

  const proporcao = total > 0 ? Math.round((valor / total) * 100) : 0
  const arcos = tom === 'total' ? montarArcos(segmentos ?? [], total) : montarArcos([{ valor, cor }], total)
  const textoValor = formatNumber(valor)

  return (
    <button
      type="button"
      className={`anel-kpi anel-kpi--${tom} dash-entra${ativo ? ' is-active' : ''}`}
      style={{ '--i': indice, '--ring': cor }}
      onClick={onClick}
      onPointerMove={aoMover}
      aria-pressed={ativo}
      aria-label={`${label}: ${textoValor}. ${comparativo}. ${ativo ? 'Filtro aplicado.' : 'Clique para filtrar a lista.'}`}
    >
      <span className="anel-kpi__anel" aria-hidden="true">
        <svg viewBox="0 0 84 84" focusable="false">
          <circle className="anel-kpi__trilho" cx="42" cy="42" r={RAIO} />
          <g transform="rotate(-90 42 42)">
            {arcos.map((arco) => (
              <circle
                key={`${arco.cor}-${arco.inicio}`}
                className="anel-kpi__arco"
                cx="42"
                cy="42"
                r={RAIO}
                stroke={arco.cor}
                strokeDasharray={`${pronto ? arco.tamanho : 0} ${CIRCUNFERENCIA}`}
                strokeDashoffset={-arco.inicio}
              />
            ))}
          </g>
        </svg>
        <span className="anel-kpi__icone">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={ICONES[tom]} />
          </svg>
        </span>
      </span>

      <span className="anel-kpi__texto" aria-hidden="true">
        <span className="anel-kpi__rotulo">{label}</span>
        <strong className="anel-kpi__valor">
          <Contagem valor={valor} />
          {tom !== 'total' && total > 0 && <small>{proporcao}%</small>}
        </strong>
        <span className="anel-kpi__dica">{comparativo}</span>
      </span>

      <span className="anel-kpi__filtro" aria-hidden="true">
        {tom === 'total' ? 'Ver todas' : ativo ? 'Filtro ativo' : 'Filtrar'}
      </span>
    </button>
  )
}

export default AnelKpi
