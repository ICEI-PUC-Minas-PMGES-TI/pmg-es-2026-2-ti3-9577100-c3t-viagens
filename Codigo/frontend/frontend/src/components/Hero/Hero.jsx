import './Hero.css'

function Hero() {
  return (
    <section className="hero">
      <div className="hero__text">
        <div className="hero__text-inner container">
          <span className="hero__eyebrow">Agência de viagens sob medida</span>

          <h1 className="hero__title">
            Viagens conduzidas
            <br />
            com atenção real.
          </h1>

          <p>
            A C3T Viagens transforma pesquisa, comparação e reserva em um
            processo simples, com um especialista acompanhando cada etapa da
            sua próxima viagem.
          </p>

          <div className="hero__actions">
            <a href="#contato" className="btn btn--primary">
              Falar com um especialista
            </a>
            <a href="#destinos" className="hero__link">
              Explorar destinos
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          </div>

          <div className="hero__meta">
            <span className="hero__meta-number"></span>
            <span className="hero__meta-text">
              
            </span>
          </div>
        </div>
      </div>

      <div
        className="hero__media"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2400&auto=format&fit=crop')",
        }}
        role="img"
        aria-label="Falésia de Uluwatu sobre o mar, em Bali"
      />
    </section>
  )
}

export default Hero