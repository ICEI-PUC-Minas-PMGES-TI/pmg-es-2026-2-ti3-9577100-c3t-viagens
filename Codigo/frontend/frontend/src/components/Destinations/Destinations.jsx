import { DESTINATIONS } from '../../data/destinations'
import './Destinations.css'

function Destinations() {
  return (
    <section className="destinations" id="destinos">
      <div className="container container--wide">
        <div className="destinations__head">
          <h2>Destinos em destaque</h2>
          <p>Uma seleção de roteiros que nossa equipe mais recomenda nesta temporada.</p>
        </div>

        <div className="destinations__grid">
          {DESTINATIONS.map((dest) => (
            <a
              key={dest.name}
              href="#contato"
              className={`destination-card${dest.featured ? ' destination-card--featured' : ''}`}
            >
              <img src={dest.img} alt={dest.name} loading="lazy" />
              <div className="destination-card__info">
                <h3>{dest.name}</h3>
                <p>{dest.note}</p>
                <span>Ver roteiro</span>
              </div>
            </a>
          ))}
        </div>

        <a href="#contato" className="destinations__all">
          Ver todos os destinos
        </a>
      </div>
    </section>
  )
}

export default Destinations