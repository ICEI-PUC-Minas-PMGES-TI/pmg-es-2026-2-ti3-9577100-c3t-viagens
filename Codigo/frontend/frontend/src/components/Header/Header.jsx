import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NAV_LINKS } from '../../data/navigation'
import {
  adminEstaAutenticado,
  aoMudarSessao,
  encerrarSessao,
  encerrarSessaoAdmin,
  estaAutenticado,
  getClienteNome,
} from '../../services/sessao'
import SeletorIdioma from '../ui/SeletorIdioma/SeletorIdioma'
import logoC3T from '../../assets/logo-c3t.png'
import './Header.css'

/** Links com "to" sao rotas do React Router; os demais sao ancoras da home. */
function NavLink({ link, ativo, onClick }) {
  if (link.to) {
    return (
      <Link to={link.to} onClick={onClick}>
        <span>{link.label}</span>
      </Link>
    )
  }

  return (
    <a href={link.href} onClick={onClick} aria-current={ativo ? 'true' : undefined} className={ativo ? 'is-active' : undefined}>
      <span>{link.label}</span>
    </a>
  )
}

// ids das seções da home referenciadas por âncoras em NAV_LINKS ("/#sobre" -> "sobre").
const IDS_SECOES = NAV_LINKS.filter((l) => l.href).map((l) => l.href.split('#')[1])

function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [secaoAtiva, setSecaoAtiva] = useState(null)
  const [autenticado, setAutenticado] = useState(estaAutenticado())
  const [admin, setAdmin] = useState(adminEstaAutenticado())
  const [nome, setNome] = useState(getClienteNome())
  const navigate = useNavigate()
  const headerRef = useRef(null)
  const toggleRef = useRef(null)

  // Fundo sólido após rolar + filete de progresso de leitura da página (sem re-render por quadro).
  useEffect(() => {
    let quadro = 0
    const atualizar = () => {
      quadro = 0
      const y = window.scrollY
      setScrolled(y > 24)
      const total = document.documentElement.scrollHeight - window.innerHeight
      headerRef.current?.style.setProperty('--read', total > 0 ? String(Math.min(1, y / total)) : '0')
    }
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar)
    }
    atualizar()
    window.addEventListener('scroll', agendar, { passive: true })
    window.addEventListener('resize', agendar)
    return () => {
      cancelAnimationFrame(quadro)
      window.removeEventListener('scroll', agendar)
      window.removeEventListener('resize', agendar)
    }
  }, [])

  // Destaca no menu a seção que está na área central da tela (scroll-spy).
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined
    const visiveis = new Map()
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => visiveis.set(e.target.id, e.isIntersecting))
        const ativa = IDS_SECOES.find((id) => visiveis.get(id))
        setSecaoAtiva(ativa ?? null)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    IDS_SECOES.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observador.observe(el)
    })
    return () => observador.disconnect()
  }, [])

  useEffect(
    () =>
      aoMudarSessao(() => {
        setAutenticado(estaAutenticado())
        setAdmin(adminEstaAutenticado())
        setNome(getClienteNome())
      }),
    [],
  )

  // Menu móvel: trava a rolagem do fundo e fecha com Esc devolvendo o foco ao botão.
  useEffect(() => {
    if (!menuOpen) return undefined
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aoTeclar = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.body.style.overflow = anterior
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [menuOpen])

  const fecharMenu = () => setMenuOpen(false)

  const sair = () => {
    encerrarSessao()
    encerrarSessaoAdmin()
    setMenuOpen(false)
    navigate('/')
  }

  const primeiroNome = nome ? nome.split(' ')[0] : ''
  const idDoLink = (link) => (link.href ? link.href.split('#')[1] : null)

  return (
    <header
      ref={headerRef}
      className={`site-header${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}
    >
      <div className="site-header__inner container container--wide">
        <Link to="/" className="site-header__brand" onClick={fecharMenu}>
          <img src={logoC3T} alt="" className="brand-logo" />
          <b translate="no">
            C3T <span>Viagens</span>
          </b>
        </Link>

        <nav className="site-header__links" aria-label="Navegação principal">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to ?? link.href} link={link} ativo={idDoLink(link) === secaoAtiva} />
          ))}
        </nav>

        <div className="site-header__auth">
          <SeletorIdioma />
          {admin ? (
            <>
              <Link to="/admin" className="site-header__ghost">
                Painel admin
              </Link>
              <button type="button" className="site-header__ghost" onClick={sair}>
                Sair
              </button>
            </>
          ) : autenticado ? (
            <>
              <Link to="/area" className="site-header__ghost site-header__user">
                <span className="site-header__avatar" aria-hidden="true">
                  {primeiroNome.charAt(0).toUpperCase()}
                </span>
                Olá, {primeiroNome}
              </Link>
              <button type="button" className="site-header__ghost" onClick={sair}>
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="site-header__ghost">
                Entrar
              </Link>
              <Link to="/cadastro" className="site-header__cta">
                Criar conta
              </Link>
            </>
          )}
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="site-header__toggle"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
          aria-controls="menu-movel"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="site-header__bars" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
      </div>

      <span className="site-header__read" aria-hidden="true" />

      {/* Painel móvel sempre montado (permite animar); `inert` tira do foco/leitor quando fechado. */}
      <nav id="menu-movel" className="site-header__mobile" aria-label="Navegação móvel" inert={!menuOpen}>
        <div className="site-header__mobile-links">
          {NAV_LINKS.map((link, i) => (
            <div key={link.to ?? link.href} style={{ '--i': i }}>
              <NavLink link={link} ativo={idDoLink(link) === secaoAtiva} onClick={fecharMenu} />
            </div>
          ))}
        </div>

        <div className="site-header__mobile-auth" style={{ '--i': NAV_LINKS.length }}>
          <SeletorIdioma />
          {admin ? (
            <>
              <Link to="/admin" onClick={fecharMenu}>
                Painel admin
              </Link>
              <button type="button" className="site-header__mobile-cta" onClick={sair}>
                Sair
              </button>
            </>
          ) : autenticado ? (
            <>
              <Link to="/area" onClick={fecharMenu}>
                Minha área ({primeiroNome})
              </Link>
              <button type="button" className="site-header__mobile-cta" onClick={sair}>
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={fecharMenu}>
                Entrar
              </Link>
              <Link to="/cadastro" className="site-header__mobile-cta" onClick={fecharMenu}>
                Criar conta
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Header