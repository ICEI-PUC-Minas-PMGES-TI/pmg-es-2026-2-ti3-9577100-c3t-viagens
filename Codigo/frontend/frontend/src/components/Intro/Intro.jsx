import './Intro.css'

function Intro() {
  return (
    <section className="intro" id="sobre">
      <div className="container container--wide intro__grid">
        <p className="intro__statement">
          Do primeiro contato ao embarque, cuidamos dos detalhes para que sua
          atenção fique livre para a viagem em si.
        </p>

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
      </div>
    </section>
  )
}

export default Intro
