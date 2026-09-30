import { Link, useLocation } from 'react-router-dom'
import { Sidebar, SidebarBody, SidebarLink, SidebarFade } from '../../ui/Sidebar/Sidebar'
import './AdminLayout.css'

function IconGrid() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="9" cy="8" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M2.8 20c.7-3.4 3.3-5.3 6.2-5.3s5.5 1.9 6.2 5.3M15.5 6.4c1.6.4 2.8 1.8 2.8 3.5 0 1.6-1 2.9-2.4 3.4M16.9 14.9c2.3.5 4 2.1 4.4 4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconSuitcase() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="3" y="7.5" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 7.5V5.8c0-.8.6-1.4 1.4-1.4h4.2c.8 0 1.4.6 1.4 1.4V7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 12.5h18" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function IconInbox() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M3.5 13.5h5l1 2.5h5l1-2.5h5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function IconWallet() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 9.5h18" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16.6" cy="14" r="1.3" fill="currentColor" />
    </svg>
  )
}

function IconBuilding() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="4" y="3.5" width="10" height="17" rx="1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="9" width="6" height="11.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 7h2M7 10.5h2M7 14h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4M17.7 17.7l-1.4-1.4M7.7 7.7 6.3 6.3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', to: '/admin', icon: <IconGrid /> },
  { key: 'clientes', label: 'Clientes', to: '/admin/clientes', icon: <IconUsers /> },
  { key: 'viagens', label: 'Viagens', to: '/admin/reservas/nova', icon: <IconSuitcase /> },
  { key: 'solicitacoes', label: 'Solicitações', to: '/admin/reservas/solicitacoes', icon: <IconInbox /> },
  { key: 'financeiro', label: 'Financeiro', icon: <IconWallet /> },
  { key: 'fornecedores', label: 'Fornecedores', icon: <IconBuilding /> },
  { key: 'configuracoes', label: 'Configurações', icon: <IconSettings /> },
]

/** Marca "C3T Viagens": o sufixo some quando a sidebar está recolhida. */
function AdminBrand() {
  return (
    <Link to="/" className="admin__brand">
      C3T{' '}
      <SidebarFade as="span" className="admin__brand-suffix" values={{ maxWidth: [96, 0] }}>
        Viagens
      </SidebarFade>
    </Link>
  )
}

/** Conteúdo da sidebar, compartilhado entre a versão desktop e a versão mobile (drawer). */
function AdminSidebarContent() {
  const location = useLocation()

  return (
    <>
      <AdminBrand />
      <SidebarFade as="span" className="admin__brand-tag" values={{ maxHeight: [24, 0], marginBottom: [36, 0] }}>
        Painel administrativo
      </SidebarFade>

      <nav className="admin__nav" aria-label="Navegação do painel">
        {NAV_ITEMS.map((item) =>
          item.to ? (
            <SidebarLink
              key={item.key}
              to={item.to}
              icon={item.icon}
              className={`admin__nav-item${location.pathname === item.to ? ' is-active' : ''}`}
            >
              {item.label}
            </SidebarLink>
          ) : (
            <SidebarLink key={item.key} icon={item.icon} disabled badge="em breve" className="admin__nav-item is-disabled">
              {item.label}
            </SidebarLink>
          ),
        )}
      </nav>

      <div className="admin__account">
        <span className="admin__account-avatar" aria-hidden="true">
          F
        </span>
        <SidebarFade as="div" values={{ maxWidth: [160, 0] }}>
          <strong>Fernanda</strong>
          <span>Administradora</span>
        </SidebarFade>
      </div>
    </>
  )
}

/**
 * Casca visual do painel administrativo: barra lateral de navegação + área de
 * conteúdo com a barra superior. "Dashboard", "Clientes", "Viagens" (cadastro
 * e lista de viagens, em /admin/reservas/nova) e "Solicitações" (mudança de
 * status das solicitações, em /admin/reservas/solicitacoes) têm rota implementada — os
 * demais itens ficam visíveis (para dar noção do produto completo) mas
 * desabilitados, com a marca "em breve".
 *
 * A sidebar (componente reutilizável em `components/ui/Sidebar`) recolhe para
 * só ícones e expande ao passar o mouse no desktop; no mobile vira uma barra
 * com botão de menu que abre um drawer com overlay.
 *
 * A autenticação do admin (login, token, `RotaProtegida` equivalente) ainda
 * depende do módulo GestaoAdministrativa do backend, que hoje só existe no
 * diagrama de classes — este layout não faz nenhuma checagem de sessão ainda.
 */
function AdminLayout({ eyebrow, title, subtitle, actions, children }) {
  return (
    <div className="admin">
      <Sidebar>
        <SidebarBody
          desktopClassName="admin__sidebar"
          mobileBarClassName="admin__sidebar-mobile-bar"
          mobilePanelClassName="admin__sidebar-mobile-panel"
          mobileBrand={
            <Link to="/" className="admin__brand">
              C3T <span>Viagens</span>
            </Link>
          }
        >
          <AdminSidebarContent />
        </SidebarBody>
      </Sidebar>

      <div className="admin__body">
        <header className="admin__topbar">
          <div>
            <span className="admin__eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="admin__topbar-actions">{actions}</div>}
        </header>

        <main className="admin__content">{children}</main>
      </div>
    </div>
  )
}

export default AdminLayout