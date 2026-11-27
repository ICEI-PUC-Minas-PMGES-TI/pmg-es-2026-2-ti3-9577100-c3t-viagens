import { useNavigate } from 'react-router-dom'
import { encerrarSessao, estaAutenticado } from '../../../services/sessao'
import {
  Sidebar,
  SidebarBody,
  SidebarBrand,
  SidebarToggleButton,
  SidebarNav,
  SidebarSection,
  SidebarLink,
  SidebarFooter,
  SidebarAccount,
  SidebarLogout,
} from '../../ui/Sidebar/Sidebar'
import BuscaFuncionalidades from '../../ui/BuscaFuncionalidades/BuscaFuncionalidades'
import SeletorIdioma from '../../ui/SeletorIdioma/SeletorIdioma'
import TopbarFlight from '../../ui/TopbarFlight/TopbarFlight'
import logoC3T from '../../../assets/logo-c3t.png'
import '../../Admin/AdminLayout/AdminLayout.css'
import './ClienteLayout.css'

function IconList() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="5" cy="6.5" r="1.2" fill="currentColor" />
      <circle cx="5" cy="12" r="1.2" fill="currentColor" />
      <circle cx="5" cy="17.5" r="1.2" fill="currentColor" />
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
   vê os caminhos para entrar ou criar conta. Itens agrupados por intenção. */
const SECOES_CLIENTE = [
  {
    key: 'conta',
    label: 'Minha conta',
    items: [
      { key: 'solicitacoes', label: 'Minhas solicitações', to: '/area', icon: <IconList /> },
      { key: 'viagens', label: 'Minhas viagens', to: '/area/viagens', icon: <IconPlane /> },
      { key: 'vouchers', label: 'Meus vouchers', to: '/area/vouchers', icon: <IconTicket /> },
      { key: 'alertas', label: 'Alertas de preço', to: '/area/alertas', icon: <IconBell /> },
      { key: 'perfil', label: 'Meu perfil', to: '/area/perfil', icon: <IconUser /> },
    ],
  },
  {
    key: 'explorar',
    label: 'Explorar',
    items: [
      { key: 'reserva', label: 'Solicitar reserva', to: '/reserva', icon: <IconSuitcase /> },
      { key: 'pacotes', label: 'Pacotes de viagem', to: '/area/pacotes', icon: <IconPackage /> },
      { key: 'destinos', label: 'Destinos', to: '/destinos', icon: <IconGlobe /> },
    ],
  },
  {
    key: 'site',
    label: 'Site',
    items: [{ key: 'site', label: 'Voltar ao site', to: '/', icon: <IconHome /> }],
  },
]

const SECOES_VISITANTE = [
  {
    key: 'explorar',
    label: 'Explorar',
    items: [{ key: 'destinos', label: 'Destinos', to: '/destinos', icon: <IconGlobe /> }],
  },
  {
    key: 'conta',
    label: 'Sua conta',
    items: [
      { key: 'login', label: 'Entrar', to: '/login', icon: <IconLogin /> },
      { key: 'cadastro', label: 'Criar conta', to: '/cadastro', icon: <IconUserPlus /> },
    ],
  },
  {
    key: 'site',
    label: 'Site',
    items: [{ key: 'site', label: 'Voltar ao site', to: '/', icon: <IconHome /> }],
  },
]

/** Conteúdo da sidebar, compartilhado entre a versão desktop e a versão mobile (drawer). */
function ClienteSidebarContent({ secoes, activeKey, tagText, inicial, nome, papel, autenticado }) {
  const navigate = useNavigate()

  const sair = () => {
    encerrarSessao()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <div className="ui-sidebar-head">
        <SidebarBrand logo={logoC3T} name="C3T" suffix="Viagens" tag={tagText} />
        <SidebarToggleButton />
      </div>

      <SidebarNav aria-label="Navegação da área do cliente">
        {secoes.map((secao) => (
          <SidebarSection key={secao.key} label={secao.label}>
            {secao.items.map((item) => (
              <SidebarLink key={item.key} to={item.to} icon={item.icon} active={item.key === activeKey}>
                {item.label}
              </SidebarLink>
            ))}
          </SidebarSection>
        ))}
      </SidebarNav>

      <SidebarFooter>
        <SidebarAccount inicial={inicial} nome={nome} papel={papel} />
        {autenticado && <SidebarLogout onClick={sair} />}
      </SidebarFooter>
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
 * A barra superior traz a busca de funcionalidades (`BuscaFuncionalidades`):
 * cliente logado e visitante enxergam atalhos diferentes.
 *
 * Diferente do admin, todos os itens de navegação têm rota implementada.
 * `variant="dashboard"` (opt-in, usado só em /area) troca o cabeçalho por uma versão compacta e
 * liga o fundo animado; sem a prop o layout é idêntico ao de sempre (Vouchers, Perfil etc.).
 * `activeKey` indica o item de menu da página atual ('solicitacoes', 'viagens', 'vouchers', 'perfil', 'pacotes', 'reserva' ou 'destinos').
 */
function ClienteLayout({ nome, activeKey = 'solicitacoes', eyebrow, title, subtitle, actions, variant, children }) {
  const autenticado = estaAutenticado()
  const secoes = autenticado ? SECOES_CLIENTE : SECOES_VISITANTE
  const primeiroNome = nome ? nome.trim().split(' ')[0] : ''
  const inicial = primeiroNome ? primeiroNome.charAt(0).toUpperCase() : autenticado ? 'C' : 'V'

  return (
    <div className={`admin cliente${variant === 'dashboard' ? ' admin--dash' : ''}`}>
      <Sidebar>
        <SidebarBody mobileBrand={<SidebarBrand logo={logoC3T} name="C3T" suffix="Viagens" />}>
          <ClienteSidebarContent
            secoes={secoes}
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
          <TopbarFlight />
          <div className="admin__topbar-search">
            <SeletorIdioma />
            <BuscaFuncionalidades
              perfil={autenticado ? 'CLIENTE' : 'VISITANTE'}
              placeholder={autenticado ? 'Buscar na sua área…' : 'O que você procura?'}
            />
          </div>

          <div className="admin__topbar-titles">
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