import './TopbarFlight.css'

/**
 * Detalhe decorativo do cabeçalho das telas internas (cliente e painel): um arco de voo
 * tracejado com um avião que o percorre e um marcador de destino que pulsa na chegada.
 *
 * É puramente visual: fica atrás do conteúdo do cabeçalho, não recebe cliques e é
 * escondido dos leitores de tela. Some em telas estreitas e com "reduzir movimento"
 * o avião fica parado no meio do arco.
 */
function TopbarFlight() {
  return (
    <div className="topbar-flight" aria-hidden="true">
      <svg viewBox="0 0 360 120" width="360" height="120" focusable="false">
        <path className="topbar-flight__arc" d="M8 108 C 84 -4, 250 -10, 350 92" />
        <circle className="topbar-flight__origin" cx="8" cy="108" r="4" />
        <circle className="topbar-flight__dest" cx="350" cy="92" r="4.5" />
        <circle className="topbar-flight__ping" cx="350" cy="92" r="4.5" />
      </svg>
      <span className="topbar-flight__plane">
        <svg viewBox="0 0 24 24" width="20" height="20" focusable="false">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
        </svg>
      </span>
    </div>
  )
}

export default TopbarFlight
