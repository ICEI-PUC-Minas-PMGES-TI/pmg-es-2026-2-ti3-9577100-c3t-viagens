import './Hero.css'

function Hero() {
  return (
    <section className="hero">
      <div
        className="hero__media"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2400&auto=format&fit=crop')",
        }}
        role="img"
        aria-label="Falésia de Uluwatu sobre o mar, em Bali"
      />

      <div className="hero__content container container--wide">
        <h1>Uma viagem bem planejada começa numa boa conversa.</h1>
        <p>
          A C3T Viagens transforma pesquisa, comparação e reserva em um processo simples,
          com um especialista acompanhando cada etapa da sua próxima viagem.
        </p>
        <div className="hero__actions">
          <a href="#destinos" className="btn btn--primary">
            Explorar destinos
          </a>
          <a href="#contato" className="btn btn--outline">
            Falar com um especialista
          </a>
        </div>
      </div>

      <div className="hero__badge">
        <strong>18 anos</strong>
        <span>organizando viagens sob medida em todo o Brasil</span>
      </div>
    </section>
  )
}

export default Hero
