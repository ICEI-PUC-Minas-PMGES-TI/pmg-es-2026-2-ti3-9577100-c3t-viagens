import { Link, useNavigate } from 'react-router-dom'
import { encerrarSessao, estaAutenticado } from '../../../services/sessao'
import { Sidebar, SidebarBody, SidebarLink, SidebarFade } from '../../ui/Sidebar/Sidebar'
import logoC3T from '../../../assets/logo-c3t.png'
import '../../Admin/AdminLayout/AdminLayout.css'
import './ClienteLayout.css'

function IconList() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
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

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-3.2V14.5H8.7v6H5.5A1.5 1.5 0 0 1 4 19v-7.8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconLogin() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M14 4.5h4.5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5H14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 12h10M10.5 8.5 14 12l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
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

function IconUserPlus() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="10" cy="8" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 20c.7-3.4 3.3-5.3 6.5-5.3M18 9v6M15 12h6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="8.2" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M4.5 19.5c1-4 3.9-6.2 7.5-6.2s6.5 2.2 7.5 6.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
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

function IconPlane() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M21 4.2 3.6 10.3c-.8.3-.8 1.3 0 1.6l5.3 1.9 1.9 5.3c.3.8 1.3.8 1.6 0L21 4.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="m8.9 13.8 12-9.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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

function IconGlobe() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 12h17" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

/* Cliente logado navega pela área do cliente; visitante (a rota /reserva é pública)
   vê os caminhos para entrar ou criar conta. */
const NAV_CLIENTE = [
  { key: 'solicitacoes', label: 'Minhas solicitações', to: '/area', icon: <IconList /> },
  { key: 'viagens', label: 'Minhas viagens', to: '/area/viagens', icon: <IconPlane /> },
  { key: 'vouchers', label: 'Meus vouchers', to: '/area/vouchers', icon: <IconTicket /> },
  { key: 'alertas', label: 'Alertas de preço', to: '/area/alertas', icon: <IconBell /> },
  { key: 'perfil', label: 'Meu perfil', to: '/area/perfil', icon: <IconUser /> },
  { key: 'pacotes', label: 'Pacotes de viagem', to: '/area/pacotes', icon: <IconPackage /> },
  { key: 'reserva', label: 'Solicitar reserva', to: '/reserva', icon: <IconSuitcase /> },
  { key: 'destinos', label: 'Destinos', to: '/destinos', icon: <IconGlobe /> },
  { key: 'site', label: 'Voltar ao site', to: '/', icon: <IconHome /> },
]

const NAV_VISITANTE = [
  { key: 'reserva', label: 'Solicitar reserva', to: '/reserva', icon: <IconSuitcase /> },
  { key: 'destinos', label: 'Destinos', to: '/destinos', icon: <IconGlobe /> },
  { key: 'login', label: 'Entrar', to: '/login', icon: <IconLogin /> },
  { key: 'cadastro', label: 'Criar conta', to: '/cadastro', icon: <IconUserPlus /> },
  { key: 'site', label: 'Voltar ao site', to: '/', icon: <IconHome /> },
]

/** Marca "C3T Viagens": só a logo fica quando a sidebar está recolhida. */
function ClienteBrand() {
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
function ClienteSidebarContent({ navItems, activeKey, tagText, inicial, nome, papel, autenticado }) {
  const navigate = useNavigate()

  const sair = () => {
    encerrarSessao()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <ClienteBrand />
      <SidebarFade as="span" className="admin__brand-tag" values={{ maxHeight: [24, 0], marginBottom: [36, 0] }}>
        {tagText}
      </SidebarFade>

      <nav className="admin__nav" aria-label="Navegação da área do cliente">
        {navItems.map((item) => (
          <SidebarLink
            key={item.key}
            to={item.to}
            icon={item.icon}
            className={`admin__nav-item${item.key === activeKey ? ' is-active' : ''}`}
            aria-current={item.key === activeKey ? 'page' : undefined}
          >
            {item.label}
          </SidebarLink>
        ))}
      </nav>

      <div className="admin__account">
        <span className="admin__account-avatar" aria-hidden="true">
          {inicial}
        </span>
        <SidebarFade as="div" values={{ maxWidth: [160, 0] }}>
          <strong>{nome}</strong>
          <span>{papel}</span>
        </SidebarFade>
      </div>

      {autenticado && (
        <button type="button" className="admin__logout" onClick={sair}>
          <IconLogout />
          <SidebarFade as="span" values={{ maxWidth: [96, 0] }}>
            Sair
          </SidebarFade>
        </button>
      )}
    </>
  )
}

/**
 * Casca visual da área do cliente: mesma estrutura do painel administrativo
 * (barra lateral de navegação + barra superior + área de conteúdo), reaproveitando
 * as classes `admin__*` e os tokens definidos em AdminLayout.css para manter
 * identidade, espaçamentos e responsividade idênticos.
 *
 * A sidebar (componente reutilizável em `components/ui/Sidebar`) recolhe para
 * só ícones e expande ao passar o mouse no desktop; no mobile vira uma barra
 * com botão de menu que abre um drawer com overlay.
 *
 * Diferente do admin, todos os itens de navegação têm rota implementada.
 * `activeKey` indica o item de menu da página atual ('solicitacoes', 'viagens', 'vouchers', 'perfil', 'pacotes', 'reserva' ou 'destinos').
 */
function ClienteLayout({ nome, activeKey = 'solicitacoes', eyebrow, title, subtitle, actions, children }) {
  const autenticado = estaAutenticado()
  const navItems = autenticado ? NAV_CLIENTE : NAV_VISITANTE
  const primeiroNome = nome ? nome.trim().split(' ')[0] : ''
  const inicial = primeiroNome ? primeiroNome.charAt(0).toUpperCase() : autenticado ? 'C' : 'V'

  return (
    <div className="admin cliente">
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
          <ClienteSidebarContent
            navItems={navItems}
            activeKey={activeKey}
            tagText={autenticado ? 'Área do cliente' : 'Reserva de viagem'}
            inicial={inicial}
            nome={primeiroNome || 'Viajante'}
            papel={autenticado ? 'Cliente' : 'Visitante'}
            autenticado={autenticado}
          />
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

export default ClienteLayout