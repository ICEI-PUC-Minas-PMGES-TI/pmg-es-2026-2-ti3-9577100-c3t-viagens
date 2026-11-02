import { useEffect, useState } from 'react'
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
import logoC3T from '../../assets/logo-c3t.png'
import './Header.css'

/** Links com "to" sao rotas do React Router; os demais sao ancoras da home. */
function NavLink({ link, onClick }) {
  if (link.to) {
    return (
      <Link to={link.to} onClick={onClick}>
        {link.label}
      </Link>
    )
  }

  return (
    <a href={link.href} onClick={onClick}>
      {link.label}
    </a>
  )
}

function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [autenticado, setAutenticado] = useState(estaAutenticado())
  const [admin, setAdmin] = useState(adminEstaAutenticado())
  const [nome, setNome] = useState(getClienteNome())
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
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

  const sair = () => {
    encerrarSessao()
    encerrarSessaoAdmin()
    setMenuOpen(false)
    navigate('/')
  }

  const primeiroNome = nome ? nome.split(' ')[0] : ''

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
      <div className="site-header__inner container container--wide">
        <Link to="/" className="site-header__brand">
          <img src={logoC3T} alt="" className="brand-logo" />
          <b>C3T <span>Viagens</span></b>
        </Link>

        <nav className="site-header__links" aria-label="Navegação principal">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to ?? link.href} link={link} />
          ))}
        </nav>

        <div className="site-header__auth">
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
              <Link to="/area" className="site-header__ghost">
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
          type="button"
          className="site-header__toggle"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            )}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <nav className="site-header__mobile" aria-label="Navegação móvel">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to ?? link.href} link={link} onClick={() => setMenuOpen(false)} />
          ))}

          {admin ? (
            <>
              <Link to="/admin" onClick={() => setMenuOpen(false)}>
                Painel admin
              </Link>
              <button type="button" className="site-header__mobile-cta" onClick={sair}>
                Sair
              </button>
            </>
          ) : autenticado ? (
            <>
              <Link to="/area" onClick={() => setMenuOpen(false)}>
                Minha área ({primeiroNome})
              </Link>
              <button type="button" className="site-header__mobile-cta" onClick={sair}>
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                Entrar
              </Link>
              <Link to="/cadastro" className="site-header__mobile-cta" onClick={() => setMenuOpen(false)}>
                Criar conta
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export default Header