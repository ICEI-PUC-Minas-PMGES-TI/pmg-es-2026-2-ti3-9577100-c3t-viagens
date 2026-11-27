import { useLocation, useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../../../services/auth'
import { encerrarSessaoAdmin, getAdminNome, getAdminTipo } from '../../../services/sessao'
import {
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
} from '../../ui/Sidebar/Sidebar'
import BuscaFuncionalidades from '../../ui/BuscaFuncionalidades/BuscaFuncionalidades'
import SeletorIdioma from '../../ui/SeletorIdioma/SeletorIdioma'
import TopbarFlight from '../../ui/TopbarFlight/TopbarFlight'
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

function IconTrend() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M3.5 17 9.5 11l4 4 7-7.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 7.5h5.5V13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Navegação em seções (agrupadas pela tarefa do usuário, não numa lista única de 16 itens).
 * Itens com `children` viram um grupo com submenu; `perfis` restringe o item a certos perfis;
 * sem `to` o item aparece desabilitado ("em breve"). Seções que ficam sem nenhum item visível
 * para o perfil logado somem por inteiro.
 */
const NAV_SECTIONS = [
  {
    key: 'geral',
    items: [{ key: 'dashboard', label: 'Dashboard', to: '/admin', icon: <IconGrid /> }],
  },
  {
    key: 'atendimento',
    label: 'Atendimento',
    items: [
      { key: 'solicitacoes', label: 'Solicitações', to: '/admin/reservas/solicitacoes', icon: <IconInbox /> },
      {
        key: 'viagens',
        label: 'Viagens',
        icon: <IconSuitcase />,
        children: [
          { key: 'cadastrar-viagem', label: 'Cadastrar viagem', to: '/admin/reservas/nova' },
          { key: 'ver-viagens', label: 'Ver viagens', to: '/admin/reservas/viagens' },
        ],
      },
      { key: 'cotacao', label: 'Cotação', to: '/admin/reservas/cotacao', icon: <IconSearch /> },
      { key: 'vouchers', label: 'Vouchers', to: '/admin/reservas/vouchers', icon: <IconTicket /> },
      { key: 'lembretes', label: 'Lembretes', to: '/admin/lembretes-checkin', icon: <IconBell /> },
    ],
  },
  {
    key: 'cadastros',
    label: 'Cadastros',
    items: [
      { key: 'clientes', label: 'Clientes', to: '/admin/clientes', icon: <IconUsers /> },
      { key: 'pacotes', label: 'Pacotes', to: '/admin/pacotes', icon: <IconPackage /> },
      { key: 'destinos', label: 'Destinos', to: '/admin/destinos', icon: <IconGlobe /> },
      { key: 'fornecedores', label: 'Fornecedores', to: '/admin/fornecedores', icon: <IconBuilding /> },
    ],
  },
  {
    key: 'gestao',
    label: 'Gestão',
    items: [
      { key: 'financeiro', label: 'Financeiro', to: '/admin/financeiro', icon: <IconWallet />, perfis: ['ADMINISTRADOR'] },
      { key: 'receitas', label: 'Receitas', to: '/admin/receitas', icon: <IconTrend />, perfis: ['ADMINISTRADOR'] },
      { key: 'relatorios', label: 'Relatórios', to: '/admin/relatorios', icon: <IconChart />, perfis: ['ADMINISTRADOR'] },
    ],
  },
  {
    key: 'sistema',
    label: 'Sistema',
    items: [
      { key: 'usuarios', label: 'Usuários', to: '/admin/usuarios', icon: <IconShield />, perfis: ['ADMINISTRADOR'] },
      { key: 'configuracoes', label: 'Configurações', icon: <IconSettings /> },
    ],
  },
]

/**
 * Uma rota está "ativa" na própria página ou em páginas internas dela
 * (ex.: /admin/reservas/viagens/12/comissao mantém "Ver viagens" marcado).
 * O dashboard (/admin) só vale em correspondência exata, senão acenderia sempre.
 */
function estaAtivo(to, pathname) {
  return pathname === to || (to !== '/admin' && pathname.startsWith(`${to}/`))
}

function AdminNavItem({ item, pathname }) {
  if (item.children) {
    const ativo = item.children.some((child) => estaAtivo(child.to, pathname))
    return (
      <SidebarGroup icon={item.icon} label={item.label} active={ativo}>
        {item.children.map((child) => (
          <SidebarLink key={child.key} to={child.to} sub active={estaAtivo(child.to, pathname)}>
            {child.label}
          </SidebarLink>
        ))}
      </SidebarGroup>
    )
  }

  if (!item.to) {
    return (
      <SidebarLink icon={item.icon} disabled badge="em breve">
        {item.label}
      </SidebarLink>
    )
  }

  return (
    <SidebarLink to={item.to} icon={item.icon} active={estaAtivo(item.to, pathname)}>
      {item.label}
    </SidebarLink>
  )
}

/** Marca "C3T Viagens" com a legenda do painel. */
function AdminBrand() {
  return <SidebarBrand logo={logoC3T} name="C3T" suffix="Viagens" tag="Painel administrativo" />
}

/** Conteúdo da sidebar, compartilhado entre a versão desktop e a versão mobile (drawer). */
function AdminSidebarContent() {
  const location = useLocation()
  const navigate = useNavigate()

  const nome = getAdminNome() || 'Administrador'
  const primeiroNome = nome.trim().split(' ')[0]
  const perfil = getAdminTipo()
  const papel = perfil === 'ATENDENTE' ? 'Atendente' : 'Administrador'

  const secoes = NAV_SECTIONS.map((secao) => ({
    ...secao,
    items: secao.items.filter((item) => !item.perfis || item.perfis.includes(perfil)),
  })).filter((secao) => secao.items.length > 0)

  const sair = () => {
    logoutAdmin().catch(() => {})
    encerrarSessaoAdmin()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <div className="ui-sidebar-head">
        <AdminBrand />
        <SidebarToggleButton />
      </div>

      <SidebarNav aria-label="Navegação do painel">
        {secoes.map((secao) => (
          <SidebarSection key={secao.key} label={secao.label}>
            {secao.items.map((item) => (
              <AdminNavItem key={item.key} item={item} pathname={location.pathname} />
            ))}
          </SidebarSection>
        ))}
      </SidebarNav>

      <SidebarFooter>
        <SidebarAccount inicial={primeiroNome.charAt(0).toUpperCase()} nome={primeiroNome} papel={papel} />
        <SidebarLogout onClick={sair} />
      </SidebarFooter>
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
 * só ícones e expande ao passar o mouse no desktop (flutuando sobre o conteúdo,
 * ou fixa, se o usuário preferir); no mobile vira uma barra com botão de menu
 * que abre um drawer com overlay.
 *
 * O acesso às rotas do painel é controlado por `RotaAdminProtegida`; aqui a
 * sidebar mostra o nome/perfil do usuário logado e o botão "Sair".
 *
 * A barra superior traz a busca de funcionalidades (`BuscaFuncionalidades`), que
 * só sugere telas liberadas para o perfil logado (administrador ou atendente).
 */
/**
 * Casca do painel administrativo. `variant="dashboard"` (opt-in) aplica o visual imersivo do dashboard:
 * cabeçalho compacto (o título vira só texto para leitores de tela) e fundo animado. As demais
 * telas não passam a prop e continuam exatamente como antes.
 */
function AdminLayout({ eyebrow, title, subtitle, actions, variant, children }) {
  // Perfil mínimo por padrão: se o tipo vier vazio, não mostra atalhos exclusivos do administrador.
  const perfilBusca = getAdminTipo() === 'ADMINISTRADOR' ? 'ADMINISTRADOR' : 'ATENDENTE'

  return (
    <div className={`admin${variant === 'dashboard' ? ' admin--dash' : ''}`}>
      <Sidebar>
        <SidebarBody
          mobileBrand={<SidebarBrand logo={logoC3T} name="C3T" suffix="Viagens" />}
        >
          <AdminSidebarContent />
        </SidebarBody>
      </Sidebar>

      <div className="admin__body">
        <header className="admin__topbar">
          <TopbarFlight />
          <div className="admin__topbar-search">
            <SeletorIdioma />
            <BuscaFuncionalidades perfil={perfilBusca} placeholder="Buscar funcionalidade do painel…" />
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

export default AdminLayout