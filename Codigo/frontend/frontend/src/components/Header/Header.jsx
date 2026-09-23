import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { NAV_LINKS } from '../../data/navigation'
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
      <div className="site-header__inner container container--wide">
        <Link to="/" className="site-header__brand">
          C3T <span>Viagens</span>
        </Link>

        <nav className="site-header__links" aria-label="Navegação principal">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to ?? link.href} link={link} />
          ))}
        </nav>

        <a href="/#contato" className="site-header__cta">
          Fale com um especialista
        </a>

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
          <a href="/#contato" className="site-header__mobile-cta" onClick={() => setMenuOpen(false)}>
            Fale com um especialista
          </a>
        </nav>
      )}
    </header>
  )
}

export default Header
