/** Ícones de traço usados na tela "Meu perfil" (24x24, herdam a cor do texto). */
const ICONES = {
  mail: (<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></>),
  phone: (<><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>),
  id: (<><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="9" cy="11" r="2" /><path d="M6 16c.4-1.6 1.6-2.4 3-2.4s2.6.8 3 2.4M15 10h3M15 13.5h3" /></>),
  calendar: (<><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" /></>),
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  lock: (<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>),
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />,
  check: <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  eye: (<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>),
  eyeoff: <path d="M4 4l16 16M10.2 6a9.6 9.6 0 0 1 1.8-.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.8M6.6 7.6A15.7 15.7 0 0 0 2.5 12S6 18.5 12 18.5c1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  plus: <path d="M12 5v14M5 12h14" />,
  plane: <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />,
  bus: (<><rect x="4" y="4" width="16" height="13" rx="3" /><path d="M4 11h16M7 17v2.5M17 17v2.5" /><circle cx="8" cy="14" r=".6" /><circle cx="16" cy="14" r=".6" /></>),
  ship: <path d="M3 17l2 3h14l2-3-9-3.5L3 17ZM12 13.5V4l5 5h-5M7 11l5-3" />,
  globe: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>),
  stamp: (<><path d="M9 14h6c1.7 0 2-1 2-2.4S15 9 15 7a3 3 0 0 0-6 0c0 2-2 3.2-2 4.6S7.3 14 9 14Z" /><path d="M5 18h14v2H5z" /></>),
  flag: <path d="M6 21V4M6 5h11l-2 4 2 4H6" />,
  sparkles: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />,
  shield: (<><path d="M12 3l7.5 3v5.5c0 4.4-3 8-7.5 9.5-4.5-1.5-7.5-5.1-7.5-9.5V6L12 3Z" /><path d="m8.8 12 2.3 2.3 4.2-4.6" /></>),
  medal: (<><circle cx="12" cy="14" r="5.5" /><path d="M8.5 9.5 6 3h4l2 4 2-4h4l-2.5 6.5M12 11.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3 1-2Z" /></>),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
}

export default function IconePerfil({ nome, tamanho = 20, cheio = false }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill={cheio ? 'currentColor' : 'none'}
      stroke={cheio ? 'none' : 'currentColor'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONES[nome]}
    </svg>
  )
}

/** Mesmo desenho, mas para ser usado DENTRO de outro <svg> (ex.: carimbo), sem <foreignObject>. */
export function GlifoPerfil({ nome, cheio = false, escala = 1, x = 0, y = 0 }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${escala})`}
      fill={cheio ? 'currentColor' : 'none'}
      stroke={cheio ? 'none' : 'currentColor'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONES[nome]}
    </g>
  )
}

/** Ícone do meio de transporte da viagem (AEREO, RODOVIARIO, MARITIMO, OUTRO). */
export function nomeIconeModal(modal) {
  return { AEREO: 'plane', RODOVIARIO: 'bus', MARITIMO: 'ship' }[modal] ?? 'globe'
}