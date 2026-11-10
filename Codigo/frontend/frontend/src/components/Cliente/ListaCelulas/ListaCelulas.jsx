import './ListaCelulas.css'

/*
 * Peças de célula das listas da área do cliente, com o mesmo visual das listas do painel admin
 * (AdminSolicitacoes / AdminVouchers): número ou data com ícone, destino com avatar redondo e
 * ações em pílulas com ícone. O CSS do admin é por página, por isso o visual vive aqui.
 */

/** Ícones de traço (24x24), os mesmos desenhos usados nas listas do admin. */
const ICONES = {
  documento: (
    <path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6" />
  ),
  ticket: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5V14a2 2 0 0 0 0-4V8.5Z" />
      <path d="M14.5 7v10" strokeDasharray="1.6 2.4" />
    </>
  ),
  calendario: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  pessoas: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </>
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  lapis: <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8 18.5 4 20zM14.5 6l3 3" />,
  lixeira: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />,
  baixar: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />,
}

export function Icone({ nome, tamanho = 14 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONES[nome]}
    </svg>
  )
}

/** Valor com um pequeno ícone cinza ao lado (número da solicitação, datas, código do voucher). */
export function CelulaIcone({ icone, children }) {
  return (
    <span className="lista__icone">
      <Icone nome={icone} />
      {children}
    </span>
  )
}

/** Valor com um avatar redondo à esquerda (`tom`: "azul" ou "verde"; o destino usa o verde). */
export function CelulaAvatar({ icone, tom = 'azul', children }) {
  return (
    <div className="lista__celula">
      <span className={`lista__avatar lista__avatar--${tom}`} aria-hidden="true">
        <Icone nome={icone} tamanho={16} />
      </span>
      <span>{children}</span>
    </div>
  )
}

/** Linha de texto menor sob o valor principal (ex.: "Pacote: ..."). */
export function Subtexto({ children }) {
  return <span className="lista__sub">{children}</span>
}

/** Container das ações da linha, alinhado à direita como no admin. */
export function Acoes({ children }) {
  return <div className="lista__acoes">{children}</div>
}

/** Pílula de ação com ícone (`tom`: "padrao" ou "perigo"). */
export function BotaoAcao({ icone, tom = 'padrao', children, ...props }) {
  return (
    <button type="button" className={`lista__acao${tom === 'perigo' ? ' lista__acao--perigo' : ''}`} {...props}>
      {icone && <Icone nome={icone} />}
      {children}
    </button>
  )
}