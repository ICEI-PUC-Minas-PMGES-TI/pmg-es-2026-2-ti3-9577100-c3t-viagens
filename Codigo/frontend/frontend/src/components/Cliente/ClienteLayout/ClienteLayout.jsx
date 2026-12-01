import { useLocation, useNavigate } from 'react-router-dom'
import { encerrarSessao, estaAutenticado } from '../../../services/sessao'
import Navegacao from '../../ui/Navegacao/Navegacao'
import CabecalhoPagina from '../../ui/CabecalhoPagina/CabecalhoPagina'
import { IconeGlobo, IconeMala, IconePacote } from '../../ui/Navegacao/icones'
import logoC3T from '../../../assets/logo-c3t.png'
import '../../Admin/AdminLayout/AdminLayout.css'
import './ClienteLayout.css'

/*
 * Cliente logado navega pela área do cliente; visitante (a rota /reserva é pública) vê os
 * caminhos para entrar ou criar conta. O perfil fica no menu da conta, não na barra.
 * `secao` é o nome que aparece na trilha do cabeçalho quando o item é um link direto.
 */
const ENTRADAS_CLIENTE = [
  { key: 'solicitacoes', label: 'Solicitações', to: '/area', secao: 'Minha conta' },
  { key: 'viagens', label: 'Viagens', to: '/area/viagens', secao: 'Minha conta' },
  { key: 'vouchers', label: 'Vouchers', to: '/area/vouchers', secao: 'Minha conta' },
  { key: 'alertas', label: 'Alertas de preço', to: '/area/alertas', secao: 'Minha conta' },
  {
    key: 'explorar',
    label: 'Explorar',
    descricao: 'Peça uma reserva, compare pacotes ou procure o próximo destino.',
    itens: [
      { key: 'reserva', label: 'Solicitar reserva', descricao: 'Conte para onde quer ir e receba uma cotação', to: '/reserva', icon: <IconeMala /> },
      { key: 'pacotes', label: 'Pacotes de viagem', descricao: 'Roteiros prontos, com tudo organizado', to: '/area/pacotes', icon: <IconePacote /> },
      { key: 'destinos', label: 'Destinos', descricao: 'Guias e fotos de lugares para se inspirar', to: '/destinos', icon: <IconeGlobo /> },
    ],
  },
]

const ENTRADAS_VISITANTE = [
  { key: 'destinos', label: 'Destinos', to: '/destinos', secao: 'Explorar' },
  { key: 'reserva', label: 'Solicitar reserva', to: '/reserva', secao: 'Explorar' },
]

// Itens da área que não são abas da barra (ficam no menu da conta).
const CHAVES_DA_CONTA = ['perfil']

/**
 * Casca da área do cliente: a mesma estrutura do painel administrativo (navegação no topo +
 * cabeçalho da página + conteúdo), reaproveitando as classes `admin__*` e os tokens de
 * AdminLayout.css para manter identidade, espaçamentos e responsividade idênticos.
 *
 * Cliente logado e visitante enxergam atalhos diferentes na paleta de comandos
 * (Ctrl/⌘ + K). `activeKey` indica o item da página atual ('solicitacoes', 'viagens',
 * 'vouchers', 'alertas', 'perfil', 'pacotes', 'reserva' ou 'destinos').
 * `variant="dashboard"` (opt-in, usado só em /area) esconde o cabeçalho visual e liga o
 * fundo animado.
 */
function ClienteLayout({ nome, activeKey = 'solicitacoes', eyebrow, title, subtitle, actions, variant, children }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const autenticado = estaAutenticado()
  const entradas = autenticado ? ENTRADAS_CLIENTE : ENTRADAS_VISITANTE
  const primeiroNome = nome ? nome.trim().split(' ')[0] : ''
  const inicial = primeiroNome ? primeiroNome.charAt(0).toUpperCase() : 'C'

  const itemAtivo = (item) => item.key === activeKey

  // Trilha: seção + item do menu da página atual (a página de perfil pertence a "Minha conta").
  let origem = eyebrow
  let destino = null
  for (const entrada of entradas) {
    if (entrada.itens) {
      const item = entrada.itens.find(itemAtivo)
      if (item) {
        origem = entrada.label
        destino = item.label
      }
    } else if (itemAtivo(entrada)) {
      origem = entrada.secao
    }
  }
  if (CHAVES_DA_CONTA.includes(activeKey)) origem = 'Minha conta'

  const sair = () => {
    encerrarSessao()
    navigate('/login', { replace: true })
  }

  return (
    <div className={`admin cliente${variant === 'dashboard' ? ' admin--dash' : ''}`}>
      <Navegacao
        marca={{ to: autenticado ? '/area' : '/', logo: logoC3T, rotulo: autenticado ? 'Minha área' : 'Reserva de viagem' }}
        entradas={entradas}
        itemAtivo={itemAtivo}
        perfilBusca={autenticado ? 'CLIENTE' : 'VISITANTE'}
        visitante={!autenticado}
        conta={
          autenticado
            ? {
                inicial,
                nome: primeiroNome || 'Viajante',
                nomeCompleto: nome?.trim() || 'Viajante',
                papel: 'Cliente',
                ativo: activeKey === 'perfil' && pathname.startsWith('/area'),
                links: [
                  { key: 'perfil', to: '/area/perfil', label: 'Meu perfil' },
                  { key: 'site', to: '/', label: 'Voltar ao site' },
                ],
                aoSair: sair,
              }
            : undefined
        }
      />

      <div className="admin__body">
        <CabecalhoPagina origem={origem} destino={destino} title={title} subtitle={subtitle} actions={actions} compacto={variant === 'dashboard'} />
        <main className="admin__content">{children}</main>
      </div>
    </div>
  )
}

export default ClienteLayout