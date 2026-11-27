import { useId, useMemo } from 'react'

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']
const RAIO_TEXTO = 78
const VOLTA = 2 * Math.PI * RAIO_TEXTO

/** Data no formato dos carimbos de passaporte: "27 NOV 2026". */
export function dataDoCarimbo(data = new Date()) {
  return `${String(data.getDate()).padStart(2, '0')} ${MESES[data.getMonth()]} ${data.getFullYear()}`
}

/**
 * Carimbo de entrada no estilo passaporte, com o nome do destino e a data de hoje.
 * Aparece "carimbando" a capa do guia (animação em DestinoInfoModal.css) e as fotos do carrossel
 * (DestinosCarrossel.css, via `className`). É só decoração:
 * o nome do destino já está no título do modal, então o SVG fica oculto para leitores de tela.
 *
 * A tinta é irregular de propósito: um filtro de ruído desloca as bordas e abre falhas, como num
 * carimbo de borracha de verdade.
 */
function CarimboGuia({ nome, className = 'dim__carimbo' }) {
  // O id vira parte de url(#...): os ":" que o useId gera atrapalham em alguns navegadores.
  const idFiltro = `carimbo-${useId().replace(/:/g, '')}`
  const idCurva = `${idFiltro}-curva`

  const texto = nome.toUpperCase()
  // Nomes longos encolhem a fonte e, se ainda assim passarem do miolo do carimbo, são comprimidos.
  const tamanho = Math.max(15, 34 - Math.max(0, texto.length - 6) * 2.2)
  const larguraNatural = texto.length * tamanho * 0.64
  const comprimir = larguraNatural > 112

  const data = useMemo(() => dataDoCarimbo(), [])

  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <path id={idCurva} d={`M100,100 m-${RAIO_TEXTO},0 a${RAIO_TEXTO},${RAIO_TEXTO} 0 1,1 ${RAIO_TEXTO * 2},0 a${RAIO_TEXTO},${RAIO_TEXTO} 0 1,1 -${RAIO_TEXTO * 2},0`} />
        <filter id={idFiltro} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="ruido" />
          <feDisplacementMap in="SourceGraphic" in2="ruido" scale="2.6" result="deslocado" />
          <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.6" result="falhas" />
          <feComposite in="deslocado" in2="falhas" operator="in" />
        </filter>
      </defs>

      <g filter={`url(#${idFiltro})`} fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="94" strokeWidth="4.5" />
        <circle cx="100" cy="100" r="88" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="62" strokeWidth="2.2" />

        <text fill="currentColor" stroke="none" fontSize="15" fontWeight="700" letterSpacing="2" fontFamily="var(--font-sans)">
          <textPath href={`#${idCurva}`} textLength={VOLTA - 4} lengthAdjust="spacing">
            GUIA DE VIAGEM • C3T VIAGENS •{' '}
          </textPath>
        </text>

        {/* Miolo: nome do destino entre dois filetes, com a data de hoje embaixo. */}
        <path d="M52 78h96M52 130h96" strokeWidth="1.6" />
        <text
          x="100"
          y={104 + tamanho * 0.14}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="currentColor"
          stroke="none"
          fontFamily="var(--font-serif)"
          fontSize={tamanho}
          fontWeight="700"
          textLength={comprimir ? 112 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {texto}
        </text>
        <text x="100" y="146" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="700" letterSpacing="1.4">
          {data}
        </text>
        {/* Avião no alto do miolo. */}
        <path
          d="M100 58.5l-2 6-9 4.6v2.4l9-2.2 1.4 5-3.6 2.6v2l5.2-1.6 5.2 1.6v-2l-3.6-2.6 1.4-5 9 2.2v-2.4l-9-4.6-2-6Z"
          fill="currentColor"
          stroke="none"
          transform="translate(0 -4)"
        />
      </g>
    </svg>
  )
}

export default CarimboGuia
