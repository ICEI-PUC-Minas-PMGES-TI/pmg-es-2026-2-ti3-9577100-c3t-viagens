import { createContext, useContext, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './Sidebar.css'

/**
 * Sidebar reutilizável, adaptada do padrão de sidebar "hover expande / mobile
 * vira drawer" (originalmente feito com Tailwind + motion) para o stack deste
 * projeto: CSS puro (tokens de `styles/tokens.css`) + estado do React.
 *
 * - Desktop: um <aside> estreito (só ícones) que expande ao passar o mouse.
 * - Mobile: uma barra fixa com botão de menu que abre um drawer com overlay.
 *
 * O tema visual (cores, espaçamento, tipografia) fica por conta das classes
 * passadas via `desktopClassName` / `mobileBarClassName` / `mobilePanelClassName`
 * (ex.: as classes já existentes em AdminLayout.css) — este arquivo só cuida
 * da mecânica (largura, posição, transições, abrir/fechar).
 */

const SidebarContext = createContext(undefined)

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

/** Provider: guarda se a sidebar está "aberta" (expandida no desktop / drawer visível no mobile). */
function Sidebar({ children, open: openProp, setOpen: setOpenProp, animate = true }) {
  const [openState, setOpenState] = useState(false)
  const open = openProp !== undefined ? openProp : openState
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState

  return <SidebarContext.Provider value={{ open, setOpen, animate }}>{children}</SidebarContext.Provider>
}

/** Ícone de menu / fechar (mesmo traço usado no botão mobile do Header). */
function IconMenuToggle({ open }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      )}
    </svg>
  )
}

function DesktopSidebar({ className, children }) {
  const { open, setOpen, animate } = useSidebar()

  return (
    <aside
      className={cx('ui-sidebar-desktop', animate && !open && 'is-collapsed', className)}
      style={{ width: animate ? (open ? 'var(--ui-sidebar-w-open, 248px)' : 'var(--ui-sidebar-w-closed, 84px)') : 'var(--ui-sidebar-w-open, 248px)' }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
    </aside>
  )
}

function MobileSidebar({ barClassName, panelClassName, brand, children }) {
  const { open, setOpen } = useSidebar()
  const { pathname } = useLocation()

  // Fecha o drawer ao navegar (inclusive ao clicar no link da página atual).
  useEffect(() => {
    setOpen(false)
  }, [pathname, setOpen])

  // Fecha com a tecla Esc enquanto o drawer está aberto.
  useEffect(() => {
    if (!open) return undefined
    const aoTeclar = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [open, setOpen])

  return (
    <>
      <div className={cx('ui-sidebar-mobile-bar', barClassName)}>
        {brand}
        <button
          type="button"
          className="ui-sidebar-mobile-toggle"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <IconMenuToggle open={open} />
        </button>
      </div>

      <div className={cx('ui-sidebar-mobile-overlay', open && 'is-open')} onClick={() => setOpen(false)} aria-hidden={!open}>
        <div className={cx('ui-sidebar-mobile-panel', panelClassName)} onClick={(event) => event.stopPropagation()}>
          {children}
        </div>
      </div>
    </>
  )
}

/**
 * Renderiza a versão desktop (colapsável no hover) e a versão mobile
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

/**
 * Elemento genérico que desaparece (opacidade + largura/altura) quando a
 * sidebar está recolhida — usado para rótulos de nav, o sufixo da marca, a
 * legenda abaixo da marca e o bloco de nome/papel da conta.
 *
 * `values` mapeia propriedade CSS -> [valor aberto, valor fechado], ex.:
 * `values={{ maxWidth: [170, 0] }}`.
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
    <Component className={className} style={computedStyle} {...rest}>
      {children}
    </Component>
  )
}

/**
 * Item de navegação da sidebar. Ícone sempre visível; rótulo (e badge
 * opcional, tipo "em breve") somem quando a sidebar está recolhida.
 * `disabled` renderiza um <span> em vez de <Link> (item ainda sem rota).
 */
function SidebarLink({ to, icon, badge, disabled, className, children, onClick, ...rest }) {
  const content = (
    <>
      <span className="ui-sidebar-link__icon" aria-hidden="true">
        {icon}
      </span>
      <SidebarFade className="ui-sidebar-link__label" values={{ maxWidth: [170, 0] }}>
        {children}
      </SidebarFade>
      {badge && (
        <SidebarFade className="admin__nav-soon" values={{ maxWidth: [90, 0] }}>
          {badge}
        </SidebarFade>
      )}
    </>
  )

  if (disabled) {
    return (
      <span className={cx('ui-sidebar-link', className)} {...rest}>
        {content}
      </span>
    )
  }

  return (
    <Link to={to} className={cx('ui-sidebar-link', className)} onClick={onClick} {...rest}>
      {content}
    </Link>
  )
}

export { Sidebar, SidebarBody, SidebarLink, SidebarFade, useSidebar }