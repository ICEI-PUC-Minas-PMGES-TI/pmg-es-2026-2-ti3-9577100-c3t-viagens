import { useLocation, useNavigate } from 'react-router-dom'
import { logoutAdmin } from '../../../services/auth'
import { encerrarSessaoAdmin, getAdminNome, getAdminTipo } from '../../../services/sessao'
import Navegacao from '../../ui/Navegacao/Navegacao'
import CabecalhoPagina from '../../ui/CabecalhoPagina/CabecalhoPagina'
import {
  IconeAviao,
  IconeBilhete,
  IconeBusca,
  IconeCaixaEntrada,
  IconeCarteira,
  IconeEngrenagem,
  IconeEscudo,
  IconeGlobo,
  IconeGrafico,
  IconeMala,
  IconePacote,
  IconePredio,
  IconeSino,
  IconeTendencia,
  IconeUsuarios,
} from '../../ui/Navegacao/icones'
import logoC3T from '../../../assets/logo-c3t.png'
import './AdminLayout.css'

/**
 * Navegação do painel, agrupada pela tarefa de quem usa (não numa lista única de 16 itens).
 * Links diretos ficam na barra; grupos abrem um painel com a descrição de cada tela.
 * `perfis` restringe um item a certos perfis; um grupo sem nenhum item visível para o perfil
 * logado some por inteiro. Item sem `to` aparece desabilitado, com a marca "em breve".
 */
const ENTRADAS = [
  { key: 'dashboard', label: 'Visão geral', to: '/admin', secao: 'Painel' },
  {
    key: 'atendimento',
    label: 'Atendimento',
    descricao: 'Do pedido do cliente até a viagem emitida e o voucher na mão dele.',
    itens: [
      { key: 'solicitacoes', label: 'Solicitações', descricao: 'Acompanhe os pedidos de reserva e mude o status', to: '/admin/reservas/solicitacoes', icon: <IconeCaixaEntrada /> },
      { key: 'cadastrar-viagem', label: 'Cadastrar viagem', descricao: 'Registre uma nova viagem para um cliente', to: '/admin/reservas/nova', icon: <IconeMala /> },
      { key: 'ver-viagens', label: 'Ver viagens', descricao: 'Liste, edite e consulte as viagens cadastradas', to: '/admin/reservas/viagens', icon: <IconeAviao /> },
      { key: 'cotacao', label: 'Cotação', descricao: 'Consulte tarifas e cotações de passagens', to: '/admin/reservas/cotacao', icon: <IconeBusca /> },
      { key: 'vouchers', label: 'Vouchers', descricao: 'Emita e envie os vouchers aos clientes', to: '/admin/reservas/vouchers', icon: <IconeBilhete /> },
      { key: 'lembretes', label: 'Lembretes', descricao: 'Acompanhe e envie os lembretes de check-in', to: '/admin/lembretes-checkin', icon: <IconeSino /> },
    ],
  },
  {
    key: 'cadastros',
    label: 'Cadastros',
    descricao: 'Quem viaja, para onde e com quem a agência trabalha.',
    itens: [
      { key: 'clientes', label: 'Clientes', descricao: 'Cadastre e consulte os clientes', to: '/admin/clientes', icon: <IconeUsuarios /> },
      { key: 'pacotes', label: 'Pacotes', descricao: 'Gerencie os pacotes de viagem', to: '/admin/pacotes', icon: <IconePacote /> },
      { key: 'destinos', label: 'Destinos', descricao: 'Cuide do conteúdo e das fotos dos destinos', to: '/admin/destinos', icon: <IconeGlobo /> },
      { key: 'fornecedores', label: 'Fornecedores', descricao: 'Companhias aéreas, hotéis e demais parceiros', to: '/admin/fornecedores', icon: <IconePredio /> },
    ],
  },
  {
    key: 'gestao',
    label: 'Gestão',
    descricao: 'O que entrou, o que falta receber e como o negócio evolui.',
    itens: [
      { key: 'financeiro', label: 'Financeiro', descricao: 'Pagamentos, valores a receber e visão financeira', to: '/admin/financeiro', icon: <IconeCarteira />, perfis: ['ADMINISTRADOR'] },
      { key: 'receitas', label: 'Receitas', descricao: 'Receita mensal e evolução das vendas', to: '/admin/receitas', icon: <IconeTendencia />, perfis: ['ADMINISTRADOR'] },
      { key: 'relatorios', label: 'Relatórios', descricao: 'Relatórios gerenciais com exportação em PDF', to: '/admin/relatorios', icon: <IconeGrafico />, perfis: ['ADMINISTRADOR'] },
    ],
  },
  {
    key: 'sistema',
    label: 'Sistema',
    descricao: 'Quem acessa o painel e como ele se comporta.',
    itens: [
      { key: 'usuarios', label: 'Usuários', descricao: 'Administradores e atendentes do sistema', to: '/admin/usuarios', icon: <IconeEscudo />, perfis: ['ADMINISTRADOR'] },
      { key: 'configuracoes', label: 'Configurações', descricao: 'Preferências gerais do painel', icon: <IconeEngrenagem />, badge: 'em breve', disabled: true },
    ],
  },
]

/**
 * Uma rota está "ativa" na própria página ou em páginas internas dela
 * (ex.: /admin/reservas/viagens/12/comissao mantém "Ver viagens" marcado).
 * O dashboard (/admin) só vale em correspondência exata, senão acenderia sempre.
 */
function estaAtivo(to, pathname) {
  if (!to) return false
  return pathname === to || (to !== '/admin' && pathname.startsWith(`${to}/`))
}

/** Remove o que o perfil não pode ver; grupos que ficam vazios saem junto. */
function entradasDoPerfil(perfil) {
  return ENTRADAS.map((entrada) =>
    entrada.itens ? { ...entrada, itens: entrada.itens.filter((item) => !item.perfis || item.perfis.includes(perfil)) } : entrada,
  ).filter((entrada) => !entrada.itens || entrada.itens.length > 0)
}

/** Descobre de que seção (e de que item) a página atual faz parte, para a trilha do cabeçalho. */
function localizar(entradas, pathname) {
  for (const entrada of entradas) {
    if (entrada.itens) {
      const item = entrada.itens.find((candidato) => estaAtivo(candidato.to, pathname))
      if (item) return { origem: entrada.label, destino: item.label }
    } else if (estaAtivo(entrada.to, pathname)) {
      return { origem: entrada.secao ?? entrada.label, destino: null }
    }
  }
  return null
}

/**
 * Casca do painel administrativo: navegação no topo (`Navegacao`) + cabeçalho da página
 * (`CabecalhoPagina`) + área de conteúdo. As páginas continuam chamando
 * `<AdminLayout eyebrow title subtitle actions variant>`; o `eyebrow` só aparece quando a
 * tela não pertence a nenhum item do menu.
 *
 * O acesso às rotas é controlado por `RotaAdminProtegida`; aqui a navegação mostra o
 * nome/perfil de quem está logado, o botão "Sair" e a paleta de comandos (Ctrl/⌘ + K), que
 * só sugere telas liberadas para o perfil.
 *
 * `variant="dashboard"` (opt-in) esconde o cabeçalho visual (o título fica só para leitores
 * de tela) e liga o fundo animado; as demais telas não passam a prop.
 */
function AdminLayout({ eyebrow, title, subtitle, actions, variant, children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const nome = getAdminNome() || 'Administrador'
  const primeiroNome = nome.trim().split(' ')[0]
  const tipo = getAdminTipo()
  // Perfil mínimo por padrão: se o tipo vier vazio, não mostra atalhos exclusivos do administrador.
  const perfil = tipo === 'ADMINISTRADOR' ? 'ADMINISTRADOR' : 'ATENDENTE'
  const papel = perfil === 'ATENDENTE' ? 'Atendente' : 'Administrador'

  const entradas = entradasDoPerfil(tipo)
  const posicao = localizar(entradas, pathname)

  const sair = () => {
    logoutAdmin().catch(() => {})
    encerrarSessaoAdmin()
    navigate('/login', { replace: true })
  }

  return (
    <div className={`admin${variant === 'dashboard' ? ' admin--dash' : ''}`}>
      <Navegacao
        marca={{ to: '/admin', logo: logoC3T, rotulo: 'Painel' }}
        entradas={entradas}
        itemAtivo={(item) => estaAtivo(item.to, pathname)}
        perfilBusca={perfil}
        conta={{
          inicial: primeiroNome.charAt(0).toUpperCase(),
          nome: primeiroNome,
          nomeCompleto: nome,
          papel,
          links: [{ key: 'site', to: '/', label: 'Ver o site da agência' }],
          aoSair: sair,
        }}
      />

      <div className="admin__body">
        <CabecalhoPagina
          origem={posicao?.origem ?? eyebrow}
          destino={posicao?.destino}
          title={title}
          subtitle={subtitle}
          actions={actions}
          compacto={variant === 'dashboard'}
        />
        <main className="admin__content">{children}</main>
      </div>
    </div>
  )
}

export default AdminLayout