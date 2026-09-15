import './Testimonial.css'

function Testimonial() {
  return (
    <section className="testimonial">
      <div
        className="testimonial__media"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=2200&auto=format&fit=crop')",
        }}
        role="img"
        aria-label="Caminho entre bambuzais em Arashiyama, Kyoto"
      />

      <div className="testimonial__panel">
        <blockquote>
          <p>
            Depois de anos organizando viagens sozinhos, foi um alívio ter
            alguém entendendo o que realmente importava para a gente.
          </p>
          <cite>Marina e Thiago, viajantes C3T desde 2021</cite>
        </blockquote>

        <dl className="testimonial__stats">
          <div>
            <dt>2.400+</dt>
            <dd>viajantes atendidos</dd>
          </div>
          <div>
            <dt>40+</dt>
            <dd>destinos com roteiro próprio</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

export default Testimonial
