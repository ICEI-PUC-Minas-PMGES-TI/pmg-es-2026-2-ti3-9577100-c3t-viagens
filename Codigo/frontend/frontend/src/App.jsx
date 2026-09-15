import { useEffect, useState } from 'react'
import './App.css'

const NAV_LINKS = [
  { label: 'Destinos', href: '#destinos' },
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'Sobre', href: '#sobre' },
  { label: 'Contato', href: '#contato' },
]

const DESTINATIONS = [
  {
    name: 'Santorini, Grécia',
    note: 'Vilarejos brancos suspensos sobre o Mar Egeu.',
    img: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=1600&auto=format&fit=crop',
    size: 'lg',
  },
  {
    name: 'Rio de Janeiro, Brasil',
    note: 'Serra, mar e cidade em uma só paisagem.',
    img: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?q=80&w=1200&auto=format&fit=crop',
    size: 'sm',
  },
  {
    name: 'Paris, França',
    note: 'Roteiros a pé pelos bairros históricos.',
    img: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=1200&auto=format&fit=crop',
    size: 'sm',
  },
  {
    name: 'Veneza, Itália',
    note: 'Canais, arquitetura e gastronomia local.',
    img: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1200&auto=format&fit=crop',
    size: 'sm',
  },
]

const STEPS = [
  {
    title: 'Conversa inicial',
    text: 'Entendemos seu estilo de viagem, o orçamento disponível e o que precisa dar certo nessa experiência.',
  },
  {
    title: 'Roteiro sob medida',
    text: 'Nossa equipe compara destinos, hospedagens e passeios, e apresenta as opções já explicadas em detalhe.',
  },
  {
    title: 'Acompanhamento contínuo',
    text: 'Da confirmação da reserva até o retorno para casa, um especialista continua disponível para ajustes.',
  },
]

function App() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="home">
      <header className={`home-nav${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="home-nav__inner">
          <a href="#" className="home-nav__brand">
            C3T <span>Viagens</span>
          </a>

          <nav className="home-nav__links" aria-label="Navegação principal">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <a href="#contato" className="home-nav__cta">
            Fale com um especialista
          </a>

          <button
            type="button"
            className="home-nav__toggle"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <nav className="home-nav__mobile" aria-label="Navegação móvel">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}
              </a>
            ))}
            <a href="#contato" className="home-nav__mobile-cta" onClick={() => setMenuOpen(false)}>
              Fale com um especialista
            </a>
          </nav>
        )}
      </header>

      <main>
        <section className="hero">
          <div className="hero__media" role="img" aria-label="Vilarejo à beira-mar em Santorini, Grécia" />
          <div className="hero__content">
            <h1>Uma viagem bem planejada começa numa boa conversa.</h1>
            <p>
              A C3T Viagens transforma pesquisa, comparação e reserva em um processo simples,
              com um especialista acompanhando cada etapa da sua próxima viagem.
            </p>
            <div className="hero__actions">
              <a href="#destinos" className="btn btn--primary">
                Explorar destinos
              </a>
              <a href="#contato" className="btn btn--ghost">
                Falar com um especialista
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </svg>
              </a>
            </div>
          </div>
        </section>

        <section className="intro" id="sobre">
          <div className="intro__statement">
            <p>
              Do primeiro contato ao embarque, cuidamos dos detalhes para que sua
              atenção fique livre para a viagem em si.
            </p>
          </div>
          <div className="intro__detail">
            <p>
              Trabalhamos com um número reduzido de destinos, todos visitados e
              revisados pela nossa equipe, para poder recomendar com segurança
              o que realmente vale a experiência.
            </p>
            <dl className="intro__stats">
              <div>
                <dt>18 anos</dt>
                <dd>atendendo viajantes</dd>
              </div>
              <div>
                <dt>40+</dt>
                <dd>destinos com roteiro próprio</dd>
              </div>
              <div>
                <dt>100%</dt>
                <dd>atendimento humano, do início ao fim</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="destinations" id="destinos">
          <div className="destinations__head">
            <h2>Destinos em destaque</h2>
            <p>Uma seleção de roteiros que nossa equipe mais recomenda nesta temporada.</p>
          </div>
          <div className="destinations__grid">
            {DESTINATIONS.map((dest) => (
              <a
                key={dest.name}
                href="#contato"
                className={`destination-card destination-card--${dest.size}`}
                style={{ backgroundImage: `url(${dest.img})` }}
              >
                <div className="destination-card__info">
                  <h3>{dest.name}</h3>
                  <p>{dest.note}</p>
                  <span>Ver roteiro</span>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="process" id="como-funciona">
          <h2>Como funciona</h2>
          <ol className="process__list">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="process__number">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="trust">
          <blockquote>
            <p>
              Depois de anos organizando viagens sozinhos, foi um alívio ter
              alguém entendendo o que realmente importava para a gente.
            </p>
            <cite>Marina e Thiago, viajantes C3T desde 2021</cite>
          </blockquote>
          <dl className="trust__stats">
            <div>
              <dt>18 anos</dt>
              <dd>de atuação</dd>
            </div>
            <div>
              <dt>2.400+</dt>
              <dd>viajantes atendidos</dd>
            </div>
            <div>
              <dt>40+</dt>
              <dd>destinos com roteiro próprio</dd>
            </div>
          </dl>
        </section>

        <section className="final-cta" id="contato">
          <div className="final-cta__media" role="img" aria-label="Balões de ar quente ao amanhecer" />
          <div className="final-cta__content">
            <h2>Pronto para planejar sua próxima viagem?</h2>
            <p>Fale com um dos nossos especialistas e receba um roteiro pensado para você.</p>
            <a href="mailto:contato@c3tviagens.com.br" className="btn btn--light">
              Começar agora
            </a>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer__grid">
          <div className="home-footer__brand">
            <p className="home-footer__logo">C3T Viagens</p>
            <p>Agência de viagens dedicada a transformar cada roteiro em uma experiência sob medida.</p>
          </div>
          <div>
            <h4>Destinos</h4>
            <ul>
              <li><a href="#destinos">Europa</a></li>
              <li><a href="#destinos">América do Sul</a></li>
              <li><a href="#destinos">Praias</a></li>
              <li><a href="#destinos">Roteiros em grupo</a></li>
            </ul>
          </div>
          <div>
            <h4>Empresa</h4>
            <ul>
              <li><a href="#sobre">Sobre nós</a></li>
              <li><a href="#como-funciona">Como funciona</a></li>
              <li><a href="#contato">Trabalhe conosco</a></li>
              <li><a href="#contato">Contato</a></li>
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
        <div className="home-footer__bottom">
          <span>© 2026 C3T Viagens. Todos os direitos reservados.</span>
          <div>
            <a href="#">Termos</a>
            <a href="#">Privacidade</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App