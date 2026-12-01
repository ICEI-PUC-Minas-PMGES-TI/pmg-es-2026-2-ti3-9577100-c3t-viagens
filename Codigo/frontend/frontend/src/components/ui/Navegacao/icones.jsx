/**
 * Conjunto único de ícones de traço (24x24, 1.6px) usado pela navegação do painel e da
 * área do cliente. Mantê-los num só lugar evita as cópias que existiam em cada layout.
 */

const base = {
  viewBox: '0 0 24 24',
  width: 18,
  height: 18,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
}

const criar = (conteudo) =>
  function Icone(props) {
    return (
      <svg {...base} {...props}>
        {conteudo}
      </svg>
    )
  }

export const IconeGrade = criar(
  <>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
  </>,
)

export const IconeUsuarios = criar(
  <>
    <circle cx="9" cy="8" r="3.3" />
    <path d="M2.8 20c.7-3.4 3.3-5.3 6.2-5.3s5.5 1.9 6.2 5.3M15.5 6.4c1.6.4 2.8 1.8 2.8 3.5 0 1.6-1 2.9-2.4 3.4M16.9 14.9c2.3.5 4 2.1 4.4 4.6" />
  </>,
)

export const IconeMala = criar(
  <>
    <rect x="3" y="7.5" width="18" height="12" rx="2" />
    <path d="M8.5 7.5V5.8c0-.8.6-1.4 1.4-1.4h4.2c.8 0 1.4.6 1.4 1.4V7.5M3 12.5h18" />
  </>,
)

export const IconeCaixaEntrada = criar(
  <>
    <path d="M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5Z" />
    <path d="M3.5 13.5h5l1 2.5h5l1-2.5h5" />
  </>,
)

export const IconeCarteira = criar(
  <>
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M3 9.5h18" />
    <circle cx="16.6" cy="14" r="1.1" fill="currentColor" stroke="none" />
  </>,
)

export const IconeBusca = criar(
  <>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5 5" />
  </>,
)

export const IconeSino = criar(
  <>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5Z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </>,
)

export const IconeGrafico = criar(
  <>
    <path d="M4 20V4M4 20h16" />
    <rect x="8" y="11" width="3" height="6" rx="0.8" />
    <rect x="13.5" y="7" width="3" height="10" rx="0.8" />
  </>,
)

export const IconePredio = criar(
  <>
    <rect x="4" y="3.5" width="10" height="17" rx="1" />
    <rect x="14" y="9" width="6" height="11.5" rx="1" />
    <path d="M7 7h2M7 10.5h2M7 14h2" />
  </>,
)

export const IconeEngrenagem = criar(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4M17.7 17.7l-1.4-1.4M7.7 7.7 6.3 6.3" />
  </>,
)

export const IconeEscudo = criar(
  <>
    <path d="M12 3.5l7 2.6v5.6c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.1l7-2.6z" />
    <path d="m9 12 2.2 2.2L15.5 10" />
  </>,
)

export const IconeBilhete = criar(
  <>
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5V14a2 2 0 0 0 0-4V8.5Z" />
    <path d="M14.5 7v10" strokeDasharray="1.6 2.4" />
  </>,
)

export const IconeGlobo = criar(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17" />
    <path d="M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z" />
  </>,
)

export const IconePacote = criar(
  <>
    <path d="M12 3.5 20 7.8v8.4L12 20.5 4 16.2V7.8L12 3.5Z" />
    <path d="M4 7.8 12 12l8-4.2M12 12v8.5" />
  </>,
)

export const IconeTendencia = criar(
  <>
    <path d="M3.5 17 9.5 11l4 4 7-7.5" />
    <path d="M15 7.5h5.5V13" />
  </>,
)

export const IconeLista = criar(
  <>
    <path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20" />
    <circle cx="5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="5" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
  </>,
)

export const IconeAviao = criar(
  <>
    <path d="M21 4.2 3.6 10.3c-.8.3-.8 1.3 0 1.6l5.3 1.9 1.9 5.3c.3.8 1.3.8 1.6 0L21 4.2Z" />
    <path d="m8.9 13.8 12-9.6" />
  </>,
)

export const IconeUsuario = criar(
  <>
    <circle cx="12" cy="8.2" r="3.6" />
    <path d="M4.5 19.5c1-4 3.9-6.2 7.5-6.2s6.5 2.2 7.5 6.2" />
  </>,
)

export const IconeSair = criar(
  <>
    <path d="M10 4.5H5.5A1.5 1.5 0 0 0 4 6v12a1.5 1.5 0 0 0 1.5 1.5H10" />
    <path d="M20 12H10M16.5 8.5 20 12l-3.5 3.5" />
  </>,
)

export const IconeSeta = criar(<path d="m7 10 5 5 5-5" />)

export const IconeMenu = criar(<path d="M4 8h16M4 16h16" />)

export const IconeFechar = criar(<path d="m6 6 12 12M18 6 6 18" />)

export const IconeEnter = criar(
  <>
    <path d="M19 6v6a2 2 0 0 1-2 2H6" />
    <path d="m9.5 10.5-3.5 3.5 3.5 3.5" />
  </>,
)

export const IconeCasa = criar(<path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-3.2V14.5H8.7v6H5.5A1.5 1.5 0 0 1 4 19v-7.8Z" />)

export const IconeEntrar = criar(
  <>
    <path d="M14 4.5h4.5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5H14" />
    <path d="M4 12h10M10.5 8.5 14 12l-3.5 3.5" />
  </>,
)

export const IconeNovoUsuario = criar(
  <>
    <circle cx="10" cy="8" r="3.3" />
    <path d="M3.5 20c.7-3.4 3.3-5.3 6.5-5.3M18 9v6M15 12h6" />
  </>,
)