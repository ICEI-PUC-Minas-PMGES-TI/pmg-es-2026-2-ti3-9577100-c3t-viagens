import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import SeletorIdioma from '../SeletorIdioma/SeletorIdioma'
import PaletaComandos from './PaletaComandos'
import { IconeBusca, IconeFechar, IconeMenu, IconeSair, IconeSeta } from './icones'
import './Navegacao.css'

/**
 * Navegação principal do painel administrativo e da área do cliente.
 *
 * Substitui a barra lateral por uma barra fixa no topo, organizada por tarefa:
 * - `entradas` é uma lista de links diretos ({ key, label, to }) e de grupos
 *   ({ key, label, descricao, itens: [{ key, label, descricao, to, icon, badge, disabled }] });
 * - cada grupo abre um painel largo com a descrição de cada tela (hover com atraso,
 *   clique, ou setas/Enter pelo teclado; Esc fecha e devolve o foco à aba);
 * - o ponto sob a aba mostra onde a pessoa está e desliza ao trocar de seção;
 * - a busca virou uma paleta de comandos (Ctrl/⌘ + K ou "/");
 * - no celular a barra vira logo + busca + menu, e o menu ocupa a tela inteira.
 *
 * Props
 * - marca: { to, logo, rotulo }
 * - entradas: veja acima
 * - itemAtivo(item): diz se um link/item representa a página atual
 * - conta: { inicial, nome, papel, links: [{ to, label, key }], aoSair, ativo } (omitida para visitante)
 * - visitante: true mostra "Entrar" e "Criar conta" no lugar da conta
 * - perfilBusca: perfil usado pela paleta ('ADMINISTRADOR', 'ATENDENTE', 'CLIENTE', 'VISITANTE')
 */

const cx = (...classes) => classes.filter(Boolean).join(' ')
const ehGrupo = (entrada) => Array.isArray(entrada.itens)

function estaDigitando(alvo) {
  if (!alvo) return false
  const tag = alvo.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || alvo.isContentEditable
}

const ehMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '')

function ItemPainel({ item, ativo, aoNavegar }) {
  const conteudo = (
    <>
      <span className="nav__icone" aria-hidden="true">
        {item.icon}
      </span>
      <span className="nav__cartao-texto">
        <strong>
          {item.label}
          {item.badge && <em className="nav__selo">{item.badge}</em>}
        </strong>
        {item.descricao && <span>{item.descricao}</span>}
      </span>
    </>
  )

  if (item.disabled || !item.to) {
    return (
      <span className="nav__cartao is-desativado" aria-disabled="true">
        {conteudo}
      </span>
    )
  }

  return (
    <Link to={item.to} className={cx('nav__cartao', ativo && 'is-ativo')} aria-current={ativo ? 'page' : undefined} onClick={aoNavegar}>
      {conteudo}
    </Link>
  )
}

function Navegacao({ marca, entradas, itemAtivo, conta, visitante = false, perfilBusca }) {
  const { pathname } = useLocation()
  const painelId = useId()
  const contaId = useId()

  const cabecalhoRef = useRef(null)
  const listaRef = useRef(null)
  const painelRef = useRef(null)
  const contaBotaoRef = useRef(null)
  const menuBotaoRef = useRef(null)
  const menuFecharRef = useRef(null)
  const temporizador = useRef(undefined)

  const [rota, setRota] = useState(pathname)
  const [grupoAberto, setGrupoAberto] = useState(null)
  const [grupoDoPainel, setGrupoDoPainel] = useState(null)
  const [contaAberta, setContaAberta] = useState(false)
  const [paletaAberta, setPaletaAberta] = useState(false)
  const [menuMovel, setMenuMovel] = useState(false)
  const [marcador, setMarcador] = useState(null)

  // Trocar de página fecha tudo (padrão "derivar estado durante a renderização").
  if (rota !== pathname) {
    setRota(pathname)
    setGrupoAberto(null)
    setContaAberta(false)
    setMenuMovel(false)
  }

  const entradaAtiva = entradas.find((entrada) => (ehGrupo(entrada) ? entrada.itens.some(itemAtivo) : itemAtivo(entrada)))
  const chaveAtiva = entradaAtiva?.key ?? null
  const painelAtual = entradas.find((entrada) => entrada.key === grupoDoPainel && ehGrupo(entrada))

  const agendar = (funcao, atraso) => {
    clearTimeout(temporizador.current)
    if (atraso === 0) funcao()
    else temporizador.current = setTimeout(funcao, atraso)
  }

  const abrirGrupo = (chave) => {
    setGrupoDoPainel(chave)
    setGrupoAberto(chave)
    setContaAberta(false)
  }

  const fecharTudo = () => {
    clearTimeout(temporizador.current)
    setGrupoAberto(null)
    setContaAberta(false)
  }

  useEffect(() => () => clearTimeout(temporizador.current), [])

  // Ponto indicador: acompanha a aba da seção atual (e se ajusta quando o texto muda de tamanho).
  useLayoutEffect(() => {
    const lista = listaRef.current
    const aba = chaveAtiva ? lista?.querySelector(`[data-aba="${chaveAtiva}"]`) : null
    if (!lista || !aba) {
      setMarcador(null)
      return undefined
    }
    const medir = () => setMarcador(aba.offsetLeft + aba.offsetWidth / 2)
    medir()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observador = new ResizeObserver(medir)
    observador.observe(lista)
    observador.observe(aba)
    return () => observador.disconnect()
  }, [chaveAtiva])

  // Atalhos globais da paleta: Ctrl/⌘ + K e "/".
  useEffect(() => {
    const aoTeclar = (event) => {
      const atalhoCtrl = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
      const atalhoBarra = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !estaDigitando(event.target)
      if (!atalhoCtrl && !atalhoBarra) return
      event.preventDefault()
      setPaletaAberta(true)
      fecharTudo()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [])

  // Clique fora e Esc fecham painéis e o menu da conta.
  useEffect(() => {
    if (!grupoAberto && !contaAberta) return undefined

    const aoClicarFora = (event) => {
      if (!cabecalhoRef.current?.contains(event.target)) fecharTudo()
    }
    const aoTeclar = (event) => {
      if (event.key !== 'Escape') return
      const abertoPeloGrupo = grupoAberto
      fecharTudo()
      if (abertoPeloGrupo) listaRef.current?.querySelector(`[data-aba="${abertoPeloGrupo}"]`)?.focus()
      else contaBotaoRef.current?.focus()
    }
    document.addEventListener('pointerdown', aoClicarFora)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('pointerdown', aoClicarFora)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [grupoAberto, contaAberta])

  // Menu do celular: trava a rolagem, Esc fecha e o foco volta ao botão que abriu.
  useEffect(() => {
    if (!menuMovel) return undefined
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aoTeclar = (event) => {
      if (event.key === 'Escape') setMenuMovel(false)
    }
    document.addEventListener('keydown', aoTeclar)
    menuFecharRef.current?.focus({ preventScroll: true })
    const botaoAbrir = menuBotaoRef.current
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', aoTeclar)
      botaoAbrir?.focus({ preventScroll: true })
    }
  }, [menuMovel])

  // Fecha o menu do celular se a tela crescer até o layout de computador.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1021px)')
    const aoMudar = (event) => {
      if (event.matches) setMenuMovel(false)
    }
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [])

  const focarPrimeiroDoPainel = () => {
    requestAnimationFrame(() => painelRef.current?.querySelector('a[href]')?.focus())
  }

  const aoClicarGrupo = (event, chave) => {
    if (grupoAberto === chave) {
      setGrupoAberto(null)
      return
    }
    abrirGrupo(chave)
    // Clique gerado pelo teclado (Enter/Espaço): leva o foco para dentro do painel.
    if (event.detail === 0) focarPrimeiroDoPainel()
  }

  const aoTeclarNaAba = (event, chave, grupo) => {
    const abas = Array.from(listaRef.current?.querySelectorAll('.nav__aba') ?? [])
    const atual = abas.indexOf(event.currentTarget)
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const destino = abas[(atual + (event.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length]
      destino?.focus()
      if (grupoAberto && destino?.dataset.aba) {
        const alvo = entradas.find((entrada) => entrada.key === destino.dataset.aba)
        if (alvo && ehGrupo(alvo)) abrirGrupo(alvo.key)
        else setGrupoAberto(null)
      }
    } else if (event.key === 'ArrowDown' && grupo) {
      event.preventDefault()
      abrirGrupo(chave)
      focarPrimeiroDoPainel()
    }
  }

  const aoSairDoPainel = (event) => {
    if (!cabecalhoRef.current?.contains(event.relatedTarget)) setGrupoAberto(null)
  }

  const abrirPaleta = () => {
    fecharTudo()
    setPaletaAberta(true)
  }

  const secoesMovel = entradas.filter(ehGrupo)
  const linksMovel = entradas.filter((entrada) => !ehGrupo(entrada))

  return (
    <>
      <header
        ref={cabecalhoRef}
        className={cx('nav', grupoAberto && 'is-painel-aberto')}
        onPointerEnter={(event) => event.pointerType === 'mouse' && clearTimeout(temporizador.current)}
        onPointerLeave={(event) => event.pointerType === 'mouse' && agendar(() => setGrupoAberto(null), 220)}
      >
        <div className="nav__barra">
          <Link to={marca.to} className="nav__marca" aria-label={`C3T Viagens — ${marca.rotulo}`}>
            <img src={marca.logo} alt="" className="nav__logo" />
            <span className="nav__marca-nome" translate="no">
              C3T <span>Viagens</span>
            </span>
            <span className="nav__marca-rotulo">{marca.rotulo}</span>
          </Link>

          <nav className="nav__principal" aria-label="Navegação principal">
            <ul className="nav__lista" ref={listaRef}>
              {entradas.map((entrada) => {
                const grupo = ehGrupo(entrada)
                const ativa = entrada.key === chaveAtiva
                if (!grupo) {
                  return (
                    <li key={entrada.key}>
                      <Link
                        to={entrada.to}
                        data-aba={entrada.key}
                        className={cx('nav__aba', ativa && 'is-ativa')}
                        aria-current={ativa ? 'page' : undefined}
                        onClick={fecharTudo}
                        onKeyDown={(event) => aoTeclarNaAba(event, entrada.key, false)}
                        onPointerEnter={(event) => event.pointerType === 'mouse' && grupoAberto && agendar(() => setGrupoAberto(null), 140)}
                      >
                        {entrada.label}
                      </Link>
                    </li>
                  )
                }
                const aberta = grupoAberto === entrada.key
                return (
                  <li key={entrada.key}>
                    <button
                      type="button"
                      data-aba={entrada.key}
                      className={cx('nav__aba', ativa && 'is-ativa', aberta && 'is-aberta')}
                      aria-expanded={aberta}
                      aria-controls={painelId}
                      onClick={(event) => aoClicarGrupo(event, entrada.key)}
                      onKeyDown={(event) => aoTeclarNaAba(event, entrada.key, true)}
                      onPointerEnter={(event) => event.pointerType === 'mouse' && agendar(() => abrirGrupo(entrada.key), grupoAberto ? 60 : 110)}
                    >
                      {entrada.label}
                      <IconeSeta className="nav__seta" width={14} height={14} />
                    </button>
                  </li>
                )
              })}
              {marcador !== null && <span className="nav__ponto" style={{ transform: `translateX(${marcador}px)` }} aria-hidden="true" />}
            </ul>
          </nav>

          <div className="nav__acoes">
            <button type="button" className="nav__busca" onClick={abrirPaleta} aria-label="Buscar no sistema" aria-keyshortcuts="Control+K Meta+K">
              <IconeBusca width={17} height={17} />
              <span className="nav__busca-texto">Buscar</span>
              <kbd className="nav__busca-tecla" aria-hidden="true">
                {ehMac ? '⌘ K' : 'Ctrl K'}
              </kbd>
            </button>

            {visitante && (
              <>
                <SeletorIdioma className="nav__idioma" />
                <Link to="/login" className="nav__entrar">
                  Entrar
                </Link>
                <Link to="/cadastro" className="btn btn--primary nav__criar">
                  Criar conta
                </Link>
              </>
            )}

            {conta && (
              <div className="nav__conta">
                <button
                  ref={contaBotaoRef}
                  type="button"
                  className={cx('nav__conta-botao', (contaAberta || conta.ativo) && 'is-aberta')}
                  aria-expanded={contaAberta}
                  aria-controls={contaId}
                  aria-label={`Menu da conta de ${conta.nome}`}
                  onClick={() => {
                    setGrupoAberto(null)
                    setContaAberta((valor) => !valor)
                  }}
                >
                  <span className="nav__avatar" aria-hidden="true">
                    {conta.inicial}
                  </span>
                  <span className="nav__conta-nome" translate="no">
                    {conta.nome}
                  </span>
                  <IconeSeta className="nav__seta" width={14} height={14} />
                </button>

                {contaAberta && (
                  <div className="nav__popover" id={contaId} role="group" aria-label="Conta">
                    <div className="nav__popover-topo">
                      <span className="nav__avatar nav__avatar--grande" aria-hidden="true">
                        {conta.inicial}
                      </span>
                      <span>
                        <strong translate="no">{conta.nomeCompleto ?? conta.nome}</strong>
                        <span>{conta.papel}</span>
                      </span>
                    </div>
                    <ul className="nav__popover-lista">
                      {conta.links?.map((link) => (
                        <li key={link.key ?? link.to}>
                          <Link to={link.to} className="nav__popover-item" onClick={fecharTudo}>
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="nav__popover-idioma">
                      <span>Idioma</span>
                      <SeletorIdioma className="nav__idioma" />
                    </div>
                    <button type="button" className="nav__popover-sair" onClick={conta.aoSair}>
                      <IconeSair width={17} height={17} />
                      Sair da conta
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              ref={menuBotaoRef}
              type="button"
              className="nav__hamburguer"
              aria-label="Abrir menu"
              aria-expanded={menuMovel}
              onClick={() => setMenuMovel(true)}
            >
              <IconeMenu width={22} height={22} />
            </button>
          </div>
        </div>

        <div
          ref={painelRef}
          id={painelId}
          className={cx('nav__painel', grupoAberto && 'is-aberto')}
          inert={!grupoAberto}
          onBlur={aoSairDoPainel}
        >
          {painelAtual && (
            <div className="nav__painel-miolo" role="region" aria-label={painelAtual.label}>
              <div className="nav__painel-intro">
                <h2>{painelAtual.label}</h2>
                {painelAtual.descricao && <p>{painelAtual.descricao}</p>}
              </div>
              <ul className="nav__painel-grade" style={{ '--colunas': Math.min(painelAtual.itens.length, 3) }}>
                {painelAtual.itens.map((item) => (
                  <li key={item.key}>
                    <ItemPainel item={item} ativo={itemAtivo(item)} aoNavegar={fecharTudo} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </header>

      <div className={cx('nav__veu', grupoAberto && 'is-aberto')} aria-hidden="true" />

      <PaletaComandos aberta={paletaAberta} aoFechar={() => setPaletaAberta(false)} perfil={perfilBusca} />

      <div className={cx('nav__folha', menuMovel && 'is-aberta')} role="dialog" aria-modal="true" aria-label="Menu de navegação" inert={!menuMovel}>
        <div className="nav__folha-topo">
          <Link to={marca.to} className="nav__marca" onClick={() => setMenuMovel(false)}>
            <img src={marca.logo} alt="" className="nav__logo" />
            <span className="nav__marca-nome" translate="no">
              C3T <span>Viagens</span>
            </span>
          </Link>
          <button ref={menuFecharRef} type="button" className="nav__hamburguer is-visivel" aria-label="Fechar menu" onClick={() => setMenuMovel(false)}>
            <IconeFechar width={22} height={22} />
          </button>
        </div>

        <div className="nav__folha-corpo">
          <button
            type="button"
            className="nav__folha-busca"
            onClick={() => {
              setMenuMovel(false)
              setPaletaAberta(true)
            }}
          >
            <IconeBusca width={18} height={18} />
            Buscar no sistema
          </button>

          {linksMovel.length > 0 && (
            <ul className="nav__folha-links">
              {linksMovel.map((link) => (
                <li key={link.key}>
                  <Link to={link.to} className={cx('nav__folha-link', itemAtivo(link) && 'is-ativo')} aria-current={itemAtivo(link) ? 'page' : undefined}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {secoesMovel.map((secao) => (
            <section key={secao.key} className="nav__folha-secao" aria-label={secao.label}>
              <h2>{secao.label}</h2>
              <ul>
                {secao.itens.map((item) => (
                  <li key={item.key}>
                    <ItemPainel item={item} ativo={itemAtivo(item)} aoNavegar={() => setMenuMovel(false)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="nav__folha-rodape">
          <SeletorIdioma className="nav__idioma" />
          {visitante && (
            <>
              <Link to="/login" className="btn btn--outline nav__folha-botao">
                Entrar
              </Link>
              <Link to="/cadastro" className="btn btn--primary nav__folha-botao">
                Criar conta
              </Link>
            </>
          )}
          {conta && (
            <>
              <div className="nav__folha-conta">
                <span className="nav__avatar nav__avatar--grande" aria-hidden="true">
                  {conta.inicial}
                </span>
                <span>
                  <strong translate="no">{conta.nomeCompleto ?? conta.nome}</strong>
                  <span>{conta.papel}</span>
                </span>
              </div>
              {conta.links?.map((link) => (
                <Link key={link.key ?? link.to} to={link.to} className="btn btn--outline nav__folha-botao">
                  {link.label}
                </Link>
              ))}
              <button type="button" className="btn btn--primary nav__folha-botao" onClick={conta.aoSair}>
                Sair da conta
              </button>
            </>
          )}
        </div>
      </div>
    </>
  )
}

export default Navegacao