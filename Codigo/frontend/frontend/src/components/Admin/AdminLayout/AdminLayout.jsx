import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../../../services/auth'
import { encerrarSessaoAdmin, getAdminNome, getAdminTipo } from '../../../services/sessao'
import { Sidebar, SidebarBody, SidebarLink, SidebarFade } from '../../ui/Sidebar/Sidebar'
import logoC3T from '../../../assets/logo-c3t.png'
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

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M15 15l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function IconChart() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M4 20V4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 20h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="8" y="11" width="3" height="6" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="7" width="3" height="10" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.6" />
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

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M12 3.5l7 2.6v5.6c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.1l7-2.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M9 12l2.2 2.2L15.5 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconTicket() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5V14a2 2 0 0 0 0-4V8.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M14.5 7v10" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1.6 2.4" />
    </svg>
  )
}

function IconGlobe() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 12h17" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function IconPackage() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M12 3.5 20 7.8v8.4L12 20.5 4 16.2V7.8L12 3.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4 7.8 12 12l8-4.2M12 12v8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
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

function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Itens com `children` viram um grupo com submenu; os demais são links diretos. */
const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', to: '/admin', icon: <IconGrid /> },
  { key: 'clientes', label: 'Clientes', to: '/admin/clientes', icon: <IconUsers /> },
  {
    key: 'viagens',
    label: 'Viagens',
    icon: <IconSuitcase />,
    children: [
      { key: 'cadastrar-viagem', label: 'Cadastrar viagem', to: '/admin/reservas/nova' },
      { key: 'ver-viagens', label: 'Ver viagens', to: '/admin/reservas/viagens' },
    ],
  },
  { key: 'solicitacoes', label: 'Solicitações', to: '/admin/reservas/solicitacoes', icon: <IconInbox /> },
  { key: 'vouchers', label: 'Vouchers', to: '/admin/reservas/vouchers', icon: <IconTicket /> },
  { key: 'cotacao', label: 'Cotação', to: '/admin/reservas/cotacao', icon: <IconSearch /> },
  { key: 'pacotes', label: 'Pacotes', to: '/admin/pacotes', icon: <IconPackage /> },
  { key: 'destinos', label: 'Destinos', to: '/admin/destinos', icon: <IconGlobe /> },
  { key: 'financeiro', label: 'Financeiro', to: '/admin/financeiro', icon: <IconWallet />, perfis: ['ADMINISTRADOR'] },
  { key: 'receitas', label: 'Receitas', to: '/admin/receitas', icon: <IconChart />, perfis: ['ADMINISTRADOR'] },
  { key: 'relatorios', label: 'Relatórios', to: '/admin/relatorios', icon: <IconChart />, perfis: ['ADMINISTRADOR'] },
  { key: 'lembretes', label: 'Lembretes', to: '/admin/lembretes-checkin', icon: <IconBell /> },
  { key: 'fornecedores', label: 'Fornecedores', to: '/admin/fornecedores', icon: <IconBuilding /> },
  { key: 'configuracoes', label: 'Configurações', icon: <IconSettings /> },
  { key: 'usuarios', label: 'Usuários', to: '/admin/usuarios', icon: <IconShield />, perfis: ['ADMINISTRADOR'] },
]

/**
 * Item de seção com submenu. Abre/fecha ao clicar e já nasce aberto quando a
 * página atual é uma das filhas. Com a sidebar recolhida (só ícones) o submenu
 * some junto com os rótulos, e reaparece ao expandir.
 */
function AdminNavGroup({ item, pathname }) {
  const ativo = item.children.some((child) => child.to === pathname)
  const [aberto, setAberto] = useState(ativo)

  return (
    <div className="admin__nav-group">
      <button
        type="button"
        className={`admin__nav-item admin__nav-item--group${ativo ? ' is-active' : ''}`}
        aria-expanded={aberto}
        onClick={() => setAberto((valor) => !valor)}
      >
        <span className="ui-sidebar-link__icon" aria-hidden="true">
          {item.icon}
        </span>
        <SidebarFade className="ui-sidebar-link__label" values={{ maxWidth: [170, 0] }}>
          {item.label}
        </SidebarFade>
        <SidebarFade className={`admin__nav-chevron${aberto ? ' is-open' : ''}`} values={{ maxWidth: [16, 0] }}>
          <IconChevron />
        </SidebarFade>
      </button>

      {aberto && (
        <SidebarFade as="div" className="admin__subnav" values={{ maxHeight: [120, 0] }}>
          {item.children.map((child) => (
            <SidebarLink
              key={child.key}
              to={child.to}
              icon={<span className="admin__subnav-dot" />}
              className={`admin__nav-item admin__subnav-item${pathname === child.to ? ' is-active' : ''}`}
            >
              {child.label}
            </SidebarLink>
          ))}
        </SidebarFade>
      )}
    </div>
  )
}

/** Marca "C3T Viagens": só a logo fica quando a sidebar está recolhida. */
function AdminBrand() {
  return (
    <Link to="/" className="admin__brand">
      <img src={logoC3T} alt="" className="brand-logo" />
      <SidebarFade as="span" className="admin__brand-name" values={{ maxWidth: [160, 0] }}>
        C3T <span className="admin__brand-suffix">Viagens</span>
      </SidebarFade>
    </Link>
  )
}

/** Conteúdo da sidebar, compartilhado entre a versão desktop e a versão mobile (drawer). */
function AdminSidebarContent() {
  const location = useLocation()
  const navigate = useNavigate()

  const nome = getAdminNome() || 'Administrador'
  const primeiroNome = nome.trim().split(' ')[0]
  const papel = getAdminTipo() === 'ATENDENTE' ? 'Atendente' : 'Administrador'

  const perfil = getAdminTipo()
  const itensVisiveis = NAV_ITEMS.filter((item) => !item.perfis || item.perfis.includes(perfil))

  const sair = () => {
    logoutAdmin().catch(() => {})
    encerrarSessaoAdmin()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <AdminBrand />
      <SidebarFade as="span" className="admin__brand-tag" values={{ maxHeight: [24, 0], marginBottom: [36, 0] }}>
        Painel administrativo
      </SidebarFade>

      <nav className="admin__nav" aria-label="Navegação do painel">
        {itensVisiveis.map((item) =>
          item.children ? (
            <AdminNavGroup key={item.key} item={item} pathname={location.pathname} />
          ) : item.to ? (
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
          {primeiroNome.charAt(0).toUpperCase()}
        </span>
        <SidebarFade as="div" values={{ maxWidth: [160, 0] }}>
          <strong>{primeiroNome}</strong>
          <span>{papel}</span>
        </SidebarFade>
      </div>

      <button type="button" className="admin__logout" onClick={sair}>
        <IconLogout />
        <SidebarFade as="span" values={{ maxWidth: [96, 0] }}>
          Sair
        </SidebarFade>
      </button>
    </>
  )
}

/**
 * Casca visual do painel administrativo: barra lateral de navegação + área de
 * conteúdo com a barra superior. "Dashboard", "Clientes", "Viagens" (submenu:
 * "Cadastrar viagem", em /admin/reservas/nova, e "Ver viagens", em
 * /admin/reservas/viagens) e "Solicitações" (mudança de
 * status das solicitações, em /admin/reservas/solicitacoes) e "Financeiro" (em /admin/financeiro) têm rota implementada — os
 * demais itens ficam visíveis (para dar noção do produto completo) mas
 * desabilitados, com a marca "em breve".
 *
 * A sidebar (componente reutilizável em `components/ui/Sidebar`) recolhe para
 * só ícones e expande ao passar o mouse no desktop; no mobile vira uma barra
 * com botão de menu que abre um drawer com overlay.
 *
 * O acesso às rotas do painel é controlado por `RotaAdminProtegida`; aqui a
 * sidebar mostra o nome/perfil do usuário logado e o botão "Sair".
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
              <img src={logoC3T} alt="" className="brand-logo" />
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