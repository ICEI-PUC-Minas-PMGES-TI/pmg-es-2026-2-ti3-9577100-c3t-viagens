import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './Sidebar.css'

/**
 * Sidebar reutilizável (CSS puro + estado do React), usada pelo painel
 * administrativo e pela área do cliente.
 *
 * Comportamento
 * - Desktop: um "trilho" estreito (só ícones) que expande ao passar o mouse ou
 *   ao receber foco do teclado. A expansão por hover FLUTUA sobre o conteúdo
 *   (não empurra a página, então nada "pula" quando o mouse passa por perto).
 *   Um botão de "fixar" deixa o menu sempre aberto — a escolha é lembrada.
 * - Mobile: barra superior com botão de menu que abre um drawer (com overlay,
 *   Esc, swipe para fechar, foco gerenciado e rolagem da página travada).
 *
 * Peças exportadas (todas themáveis pelas variáveis `--ui-sb-*` em Sidebar.css):
 * Sidebar, SidebarBody, SidebarBrand, SidebarToggleButton, SidebarNav,
 * SidebarSection, SidebarLink, SidebarGroup, SidebarFooter, SidebarAccount,
 * SidebarLogout e SidebarFade.
 */

const SidebarContext = createContext(undefined)

const CHAVE_FIXADA = 'c3t:sidebarFixada'

function useSidebar() {
  const context = useContext(SidebarContext)
  if (!context) {
    throw new Error('useSidebar precisa ser usado dentro de <Sidebar>')
  }
  return context
}

function cx(...classes) {
  return classes.filter(Boolean).join(' ')
}

function lerFixada() {
  try {
    return localStorage.getItem(CHAVE_FIXADA) === '1'
  } catch {
    return false
  }
}

/**
 * Provider. Guarda: `open` (hover/foco no desktop), `pinned` (menu fixado
 * aberto, persistido) e `mobileOpen` (drawer visível no mobile). Estados
 * separados para que o hover do desktop nunca trave a rolagem da página.
 */
function Sidebar({ children, animate = true }) {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(lerFixada)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_FIXADA, pinned ? '1' : '0')
    } catch {
      /* armazenamento indisponível: a preferência só vale nesta sessão */
    }
  }, [pinned])

  const togglePinned = useCallback(() => setPinned((valor) => !valor), [])

  const value = useMemo(
    () => ({ open, setOpen, pinned, togglePinned, mobileOpen, setMobileOpen, animate, isMobile: false }),
    [open, pinned, togglePinned, mobileOpen, animate],
  )

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
}

/* ------------------------------------------------------------------ */
/* Ícones                                                              */
/* ------------------------------------------------------------------ */

function IconMenuToggle({ open }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      )}
    </svg>
  )
}

function IconPanel({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9.5 4.5v15" stroke="currentColor" strokeWidth="1.6" />
      {filled && <rect x="4.3" y="5.3" width="5.2" height="13.4" rx="1.6" fill="currentColor" stroke="none" />}
    </svg>
  )
}

function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconLogout() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M10 4.5H5.5A1.5 1.5 0 0 0 4 6v12a1.5 1.5 0 0 0 1.5 1.5H10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 12H10M16.5 8.5 20 12l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Casca: desktop (trilho) e mobile (drawer)                           */
/* ------------------------------------------------------------------ */

function DesktopSidebar({ className, children }) {
  const ctx = useSidebar()
  const { open: hovering, setOpen, pinned, animate } = ctx
  const expanded = !animate || hovering || pinned
  const timer = useRef(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  // Pequeno atraso na entrada/saída evita abrir/fechar "por acidente" quando o
  // mouse só atravessa a borda da tela ou sai por um instante.
  const agendar = (valor, atraso) => {
    clearTimeout(timer.current)
    if (atraso === 0) {
      setOpen(valor)
      return
    }
    timer.current = setTimeout(() => setOpen(valor), atraso)
  }

  const value = useMemo(() => ({ ...ctx, open: expanded }), [ctx, expanded])

  return (
    <div className={cx('ui-sidebar-rail', pinned && 'is-pinned')}>
      <SidebarContext.Provider value={value}>
        <aside
          className={cx('ui-sidebar-desktop', !expanded && 'is-collapsed', expanded && !pinned && 'is-floating', className)}
          onMouseEnter={() => agendar(true, 70)}
          onMouseLeave={() => agendar(false, 180)}
          onFocus={(event) => {
            // Só expande por foco de teclado (não ao clicar com o mouse).
            if (event.target.matches?.(':focus-visible')) agendar(true, 0)
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) agendar(false, 0)
          }}
        >
          {children}
        </aside>
      </SidebarContext.Provider>
    </div>
  )
}

function MobileSidebar({ barClassName, panelClassName, brand, children }) {
  const ctx = useSidebar()
  const { mobileOpen: open, setMobileOpen: setOpen } = ctx
  const { pathname } = useLocation()
  const toggleRef = useRef(null)
  const panelRef = useRef(null)
  const toqueInicial = useRef(null)

  // No mobile o conteúdo é sempre exibido completo (sem modo "só ícones").
  const value = useMemo(() => ({ ...ctx, open: true, animate: false, isMobile: true }), [ctx])

  // Fecha o drawer ao navegar (inclusive ao clicar no link da página atual).
  useEffect(() => {
    setOpen(false)
  }, [pathname, setOpen])

  // Fecha se a tela crescer até o layout desktop.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 981px)')
    const aoMudar = (event) => {
      if (event.matches) setOpen(false)
    }
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [setOpen])

  // Enquanto aberto: Esc fecha, a página atrás não rola e o foco vai para o
  // botão "Fechar"; ao fechar, o foco volta para o botão que abriu o menu.
  useEffect(() => {
    if (!open) return undefined

    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const aoTeclar = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', aoTeclar)

    const botaoFechar = panelRef.current?.querySelector('.ui-sidebar-toggle')
    botaoFechar?.focus({ preventScroll: true })

    const botaoAbrir = toggleRef.current
    return () => {
      document.body.style.overflow = overflowAnterior
      document.removeEventListener('keydown', aoTeclar)
      botaoAbrir?.focus({ preventScroll: true })
    }
  }, [open, setOpen])

  // Gesto de arrastar para a esquerda fecha o drawer.
  const aoTocar = (event) => {
    toqueInicial.current = event.touches[0].clientX
  }
  const aoSoltar = (event) => {
    if (toqueInicial.current == null) return
    const delta = event.changedTouches[0].clientX - toqueInicial.current
    toqueInicial.current = null
    if (delta < -60) setOpen(false)
  }

  return (
    <SidebarContext.Provider value={value}>
      <div className={cx('ui-sidebar-mobile-bar', barClassName)}>
        {brand}
        <button
          ref={toggleRef}
          type="button"
          className="ui-sidebar-mobile-toggle"
          aria-label="Abrir menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <IconMenuToggle open={false} />
        </button>
      </div>

      <div className={cx('ui-sidebar-mobile-overlay', open && 'is-open')} onClick={() => setOpen(false)}>
        <div
          ref={panelRef}
          className={cx('ui-sidebar-mobile-panel', panelClassName)}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          inert={!open}
          onClick={(event) => event.stopPropagation()}
          onTouchStart={aoTocar}
          onTouchEnd={aoSoltar}
        >
          {children}
        </div>
      </div>
    </SidebarContext.Provider>
  )
}

/**
 * Renderiza a versão desktop (trilho que expande) e a versão mobile
 * (barra + drawer) a partir do mesmo `children`.
 */
function SidebarBody({ children, desktopClassName, mobileBarClassName, mobilePanelClassName, mobileBrand }) {
  return (
    <>
      <DesktopSidebar className={desktopClassName}>{children}</DesktopSidebar>
      <MobileSidebar barClassName={mobileBarClassName} panelClassName={mobilePanelClassName} brand={mobileBrand}>
        {children}
      </MobileSidebar>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

/**
 * Elemento que desaparece (opacidade + largura/altura) quando a sidebar está
 * recolhida. `values` mapeia propriedade CSS -> [valor aberto, valor fechado],
 * ex.: `values={{ maxWidth: [170, 0] }}`.
 */
function SidebarFade({ as: Component = 'span', className, values = {}, style, children, ...rest }) {
  const { open, animate } = useSidebar()

  const computedStyle = {
    opacity: animate ? (open ? 1 : 0) : 1,
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    transition: 'opacity 0.2s ease, max-width 0.3s ease, max-height 0.3s ease, margin 0.3s ease',
    ...style,
  }

  for (const [prop, [onValue, offValue]] of Object.entries(values)) {
    computedStyle[prop] = animate ? (open ? onValue : offValue) : onValue
  }

  return (
    <Component className={cx('ui-sidebar-fade', className)} style={computedStyle} {...rest}>
      {children}
    </Component>
  )
}

/** Marca: logo sempre visível; nome (e legenda opcional) somem com a sidebar recolhida. */
function SidebarBrand({ to = '/', logo, name, suffix, tag }) {
  return (
    <Link to={to} className="ui-sidebar-brand" aria-label={tag ? `${name} ${suffix} — ${tag}` : `${name} ${suffix}`}>
      <img src={logo} alt="" className="brand-logo ui-sidebar-brand__logo" />
      <SidebarFade className="ui-sidebar-brand__text" values={{ maxWidth: [170, 0] }}>
        <span className="ui-sidebar-brand__name" translate="no">
          {name} <span className="ui-sidebar-brand__suffix">{suffix}</span>
        </span>
        {tag && <span className="ui-sidebar-brand__tag">{tag}</span>}
      </SidebarFade>
    </Link>
  )
}

/** Desktop: botão de fixar/desafixar o menu aberto. Mobile: botão de fechar o drawer. */
function SidebarToggleButton() {
  const { isMobile, pinned, togglePinned, setMobileOpen } = useSidebar()

  if (isMobile) {
    return (
      <button type="button" className="ui-sidebar-toggle" aria-label="Fechar menu" onClick={() => setMobileOpen(false)}>
        <IconMenuToggle open />
      </button>
    )
  }

  const rotulo = pinned ? 'Desafixar menu (recolher ao tirar o mouse)' : 'Fixar menu aberto'

  return (
    <SidebarFade className="ui-sidebar-toggle-slot" values={{ maxWidth: [40, 0] }}>
      <button
        type="button"
        className={cx('ui-sidebar-toggle', pinned && 'is-pinned')}
        aria-pressed={pinned}
        aria-label={rotulo}
        title={rotulo}
        onClick={togglePinned}
      >
        <IconPanel filled={pinned} />
      </button>
    </SidebarFade>
  )
}

/**
 * Área rolável com os itens. Mostra um esmaecido no topo/rodapé quando há
 * mais itens fora da vista e rola até o item ativo ao trocar de página.
 */
function SidebarNav({ className, children, ...rest }) {
  const ref = useRef(null)
  const { pathname } = useLocation()

  const atualizarBordas = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.dataset.fadeTop = String(el.scrollTop > 4)
    el.dataset.fadeBottom = String(el.scrollHeight - el.clientHeight - el.scrollTop > 4)
  }, [])

  // Recalcula quando o espaço ou o conteúdo muda (ex.: abrir um submenu).
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    atualizarBordas()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(atualizarBordas)
    observer.observe(el)
    Array.from(el.children).forEach((filho) => observer.observe(filho))
    return () => observer.disconnect()
  })

  useEffect(() => {
    const nav = ref.current
    const ativo = nav?.querySelector('[aria-current="page"]')
    if (!nav || !ativo) return
    const caixaNav = nav.getBoundingClientRect()
    if (caixaNav.height === 0) return // versão escondida (desktop x mobile)
    const caixaItem = ativo.getBoundingClientRect()
    const margem = 28
    if (caixaItem.top < caixaNav.top + margem) {
      nav.scrollTop -= caixaNav.top + margem - caixaItem.top
    } else if (caixaItem.bottom > caixaNav.bottom - margem) {
      nav.scrollTop += caixaItem.bottom - (caixaNav.bottom - margem)
    }
  }, [pathname])

  return (
    <nav ref={ref} className={cx('ui-sidebar-nav', className)} onScroll={atualizarBordas} {...rest}>
      {children}
    </nav>
  )
}

/** Agrupa itens sob um rótulo. Recolhida, o rótulo vira um traço divisor. */
function SidebarSection({ label, children }) {
  const id = useId()

  return (
    <div className="ui-sidebar-section" role="group" aria-labelledby={label ? id : undefined}>
      {label && (
        <div className="ui-sidebar-section__head">
          <SidebarFade id={id} className="ui-sidebar-section__label" values={{ maxWidth: [170, 0] }}>
            {label}
          </SidebarFade>
          <span className="ui-sidebar-section__rule" aria-hidden="true" />
        </div>
      )}
      <div className="ui-sidebar-section__items">{children}</div>
    </div>
  )
}

/**
 * Item de navegação. Ícone sempre visível; rótulo (e badge opcional, tipo
 * "em breve") somem quando recolhida. `active` marca a página atual;
 * `sub` é o estilo compacto de item de submenu; `disabled` renderiza um
 * <span> (item ainda sem rota).
 */
function SidebarLink({ to, icon, badge, disabled, active, sub, className, children, onClick, ...rest }) {
  const classes = cx(
    'ui-sidebar-link',
    sub && 'ui-sidebar-link--sub',
    active && 'is-active',
    disabled && 'is-disabled',
    className,
  )

  const content = (
    <>
      <span className="ui-sidebar-link__icon" aria-hidden="true">
        {sub ? <span className="ui-sidebar-link__dot" /> : icon}
      </span>
      <SidebarFade className="ui-sidebar-link__label" values={{ maxWidth: [170, 0] }}>
        {children}
      </SidebarFade>
      {badge && (
        <SidebarFade className="ui-sidebar-badge" values={{ maxWidth: [90, 0] }}>
          {badge}
        </SidebarFade>
      )}
    </>
  )

  if (disabled) {
    return (
      <span className={classes} aria-disabled="true" {...rest}>
        {content}
      </span>
    )
  }

  return (
    <Link to={to} className={classes} onClick={onClick} aria-current={active ? 'page' : undefined} {...rest}>
      {content}
    </Link>
  )
}

/**
 * Item com submenu. Abre/fecha com animação, nasce aberto (e reabre) quando a
 * página atual é uma das filhas e, com a sidebar recolhida, o submenu fica
 * oculto e reaparece ao expandir.
 */
function SidebarGroup({ icon, label, active, children }) {
  const [aberto, setAberto] = useState(Boolean(active))
  const [ativoAnterior, setAtivoAnterior] = useState(Boolean(active))
  const id = useId()

  // Ao entrar numa página filha (ex.: por um link dentro da página), abre o grupo.
  if (Boolean(active) !== ativoAnterior) {
    setAtivoAnterior(Boolean(active))
    if (active) setAberto(true)
  }

  return (
    <div className={cx('ui-sidebar-group', aberto && 'is-open')}>
      <button
        type="button"
        className={cx('ui-sidebar-link', 'ui-sidebar-link--group', active && 'is-active')}
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto((valor) => !valor)}
      >
        <span className="ui-sidebar-link__icon" aria-hidden="true">
          {icon}
        </span>
        <SidebarFade className="ui-sidebar-link__label" values={{ maxWidth: [170, 0] }}>
          {label}
        </SidebarFade>
        <SidebarFade className="ui-sidebar-chevron" values={{ maxWidth: [16, 0] }}>
          <IconChevron />
        </SidebarFade>
      </button>

      <div className="ui-sidebar-subnav-wrap" id={id}>
        <div className="ui-sidebar-subnav" inert={!aberto}>
          {children}
        </div>
      </div>
    </div>
  )
}

/** Rodapé fixo da sidebar (conta + sair). */
function SidebarFooter({ children }) {
  return <div className="ui-sidebar-footer">{children}</div>
}

function SidebarAccount({ inicial, nome, papel }) {
  return (
    <div className="ui-sidebar-account">
      <span className="ui-sidebar-account__avatar" aria-hidden="true">
        {inicial}
      </span>
      <SidebarFade as="div" className="ui-sidebar-account__info" values={{ maxWidth: [170, 0] }}>
        <strong>{nome}</strong>
        <span>{papel}</span>
      </SidebarFade>
    </div>
  )
}

function SidebarLogout({ onClick }) {
  return (
    <button type="button" className="ui-sidebar-logout" onClick={onClick}>
      <span className="ui-sidebar-link__icon" aria-hidden="true">
        <IconLogout />
      </span>
      <SidebarFade className="ui-sidebar-link__label" values={{ maxWidth: [96, 0] }}>
        Sair da conta
      </SidebarFade>
    </button>
  )
}

export {
  Sidebar,
  SidebarBody,
  SidebarBrand,
  SidebarToggleButton,
  SidebarNav,
  SidebarSection,
  SidebarLink,
  SidebarGroup,
  SidebarFooter,
  SidebarAccount,
  SidebarLogout,
  SidebarFade,
  useSidebar,
}