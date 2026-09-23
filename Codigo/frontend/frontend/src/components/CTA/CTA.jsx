import { Link } from 'react-router-dom'
import './CTA.css'

function CTA() {
  return (
    <section className="final-cta" id="contato">
      <div
        className="final-cta__media"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?q=80&w=2200&auto=format&fit=crop')",
        }}
        role="img"
        aria-label="Balões de ar quente ao amanhecer na Capadócia"
      />

      <div className="final-cta__content container container--wide">
        <div className="final-cta__box">
          <h2>Pronto para planejar sua próxima viagem?</h2>
          <p>Fale com um dos nossos especialistas e receba um roteiro pensado para você.</p>
          <Link to="/reserva" className="btn btn--light">
            Começar agora
          </Link>
        </div>
      </div>
    </section>
  )
}

export default CTA
