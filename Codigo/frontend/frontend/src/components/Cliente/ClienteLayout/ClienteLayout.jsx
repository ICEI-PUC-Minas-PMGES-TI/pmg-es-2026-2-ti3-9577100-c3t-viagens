import { Link } from 'react-router-dom'
import { estaAutenticado } from '../../../services/sessao'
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

function IconUserPlus() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="10" cy="8" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 20c.7-3.4 3.3-5.3 6.5-5.3M18 9v6M15 12h6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/* Cliente logado navega pela área do cliente; visitante (a rota /reserva é pública)
   vê os caminhos para entrar ou criar conta. */
const NAV_CLIENTE = [
  { key: 'solicitacoes', label: 'Minhas solicitações', to: '/area', icon: IconList },
  { key: 'reserva', label: 'Solicitar reserva', to: '/reserva', icon: IconSuitcase },
  { key: 'site', label: 'Voltar ao site', to: '/', icon: IconHome },
]

const NAV_VISITANTE = [
  { key: 'reserva', label: 'Solicitar reserva', to: '/reserva', icon: IconSuitcase },
  { key: 'login', label: 'Entrar', to: '/login', icon: IconLogin },
  { key: 'cadastro', label: 'Criar conta', to: '/cadastro', icon: IconUserPlus },
  { key: 'site', label: 'Voltar ao site', to: '/', icon: IconHome },
]

/**
 * Casca visual da área do cliente: mesma estrutura do painel administrativo
 * (barra lateral de navegação + barra superior + área de conteúdo), reaproveitando
 * as classes `admin__*` e os tokens definidos em AdminLayout.css para manter
 * identidade, espaçamentos e responsividade idênticos.
 *
 * Diferente do admin, todos os itens de navegação têm rota implementada.
 * `activeKey` indica o item de menu da página atual ('solicitacoes' ou 'reserva').
 */
function ClienteLayout({ nome, activeKey = 'solicitacoes', eyebrow, title, subtitle, actions, children }) {
  const autenticado = estaAutenticado()
  const navItems = autenticado ? NAV_CLIENTE : NAV_VISITANTE
  const primeiroNome = nome ? nome.trim().split(' ')[0] : ''
  const inicial = primeiroNome ? primeiroNome.charAt(0).toUpperCase() : autenticado ? 'C' : 'V'

  return (
    <div className="admin cliente">
      <aside className="admin__sidebar">
        <Link to="/" className="admin__brand">
          C3T <span>Viagens</span>
        </Link>
        <span className="admin__brand-tag">{autenticado ? 'Área do cliente' : 'Reserva de viagem'}</span>

        <nav className="admin__nav" aria-label="Navegação da área do cliente">
          {navItems.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className={`admin__nav-item${item.key === activeKey ? ' is-active' : ''}`}
              aria-current={item.key === activeKey ? 'page' : undefined}
            >
              <item.icon />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="admin__account">
          <span className="admin__account-avatar" aria-hidden="true">
            {inicial}
          </span>
          <div>
            <strong>{primeiroNome || 'Viajante'}</strong>
            <span>{autenticado ? 'Cliente' : 'Visitante'}</span>
          </div>
        </div>
      </aside>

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