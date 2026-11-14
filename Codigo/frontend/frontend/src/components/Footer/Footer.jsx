import { Link } from 'react-router-dom'
import logoC3T from '../../assets/logo-c3t.png'
import './Footer.css'

function voltarAoTopo() {
  const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduzido ? 'auto' : 'smooth' })
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__wordmark" aria-hidden="true">
        C3T
      </div>

      <div className="container container--wide site-footer__grid">
        <div className="site-footer__brand">
          <p className="site-footer__logo">
            <img src={logoC3T} alt="" className="brand-logo brand-logo--lg" />
            <span>
              C3T <i>Viagens</i>
            </span>
          </p>
          <p>Agência de viagens dedicada a transformar cada roteiro em uma experiência sob medida.</p>
        </div>

        <nav aria-label="Explorar">
          <h4>Explorar</h4>
          <ul>
            <li>
              <Link to="/destinos">Requisitos e dicas por destino</Link>
            </li>
            <li>
              <a href="/#destinos">Vitrine de destinos</a>
            </li>
            <li>
              <a href="/#como-funciona">Como funciona</a>
            </li>
            <li>
              <a href="/#sobre">Sobre nós</a>
            </li>
          </ul>
        </nav>

        <nav aria-label="Sua viagem">
          <h4>Sua viagem</h4>
          <ul>
            <li>
              <Link to="/reserva">Solicitar uma viagem</Link>
            </li>
            <li>
              <Link to="/login">Entrar</Link>
            </li>
            <li>
              <Link to="/cadastro">Criar conta</Link>
            </li>
          </ul>
        </nav>

        <div>
          <h4>Contato</h4>
          <ul>
            <li>
              <a href="mailto:contato@c3tviagens.com.br">contato@c3tviagens.com.br</a>
            </li>
            <li>(31) 0000-0000</li>
            <li>Atendimento em todo o Brasil</li>
          </ul>
        </div>
      </div>

      <div className="container container--wide site-footer__bottom">
        <span>© 2026 C3T Viagens. Todos os direitos reservados.</span>
        <div>
          <a href="#">Termos</a>
          <a href="#">Privacidade</a>
          <button type="button" className="site-footer__top" onClick={voltarAoTopo}>
            Voltar ao topo
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  )
}

export default Footer