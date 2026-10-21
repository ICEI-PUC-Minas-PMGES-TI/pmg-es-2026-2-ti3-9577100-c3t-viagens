import logoC3T from '../../assets/logo-c3t.png'
import './Footer.css'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container container--wide site-footer__grid">
        <div className="site-footer__brand">
          <p className="site-footer__logo">
            <img src={logoC3T} alt="" className="brand-logo brand-logo--lg" />
            <span>C3T Viagens</span>
          </p>
          <p>Agência de viagens dedicada a transformar cada roteiro em uma experiência sob medida.</p>
        </div>

        <div>
          <h4>Destinos</h4>
          <ul>
            <li><a href="/#destinos">Europa</a></li>
            <li><a href="/#destinos">América do Sul</a></li>
            <li><a href="/#destinos">Praias</a></li>
            <li><a href="/#destinos">Roteiros em grupo</a></li>
            <li><a href="/destinos">Requisitos e dicas por destino</a></li>
          </ul>
        </div>

        <div>
          <h4>Empresa</h4>
          <ul>
            <li><a href="/#sobre">Sobre nós</a></li>
            <li><a href="/#como-funciona">Como funciona</a></li>
            <li><a href="/#contato">Trabalhe conosco</a></li>
            <li><a href="/#contato">Contato</a></li>
          </ul>
        </div>

        <div>
          <h4>Contato</h4>
          <ul>
            <li>contato@c3tviagens.com.br</li>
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
        </div>
      </div>
    </footer>
  )
}

export default Footer