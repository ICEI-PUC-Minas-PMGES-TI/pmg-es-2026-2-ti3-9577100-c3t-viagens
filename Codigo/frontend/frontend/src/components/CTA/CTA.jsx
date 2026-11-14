import { useRef } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../Reveal/Reveal'
import './CTA.css'

const FOTO_CTA = 'https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?q=80&w=2000&auto=format&fit=crop'

/**
 * Chamada final + contato (âncora #contato, usada no menu). O botão principal "atrai" levemente o
 * cursor (efeito magnético) — só em dispositivos com mouse e sem prefers-reduced-motion.
 */
function CTA() {
  const botao = useRef(null)

  const atrair = (event) => {
    const el = botao.current
    if (!el || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const caixa = el.getBoundingClientRect()
    const dx = (event.clientX - (caixa.left + caixa.width / 2)) / caixa.width
    const dy = (event.clientY - (caixa.top + caixa.height / 2)) / caixa.height
    el.style.transform = `translate(${(dx * 14).toFixed(1)}px, ${(dy * 10).toFixed(1)}px)`
  }
  const soltar = () => {
    if (botao.current) botao.current.style.transform = ''
  }

  return (
    <section className="final-cta" id="contato" aria-labelledby="cta-titulo">
      <img
        className="final-cta__media"
        src={FOTO_CTA}
        alt="Balões de ar quente ao amanhecer na Capadócia"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = 'none'
        }}
      />
      <div className="final-cta__veil" aria-hidden="true" />

      <div className="final-cta__content container container--wide">
        <Reveal>
          <span className="home-eyebrow home-eyebrow--dark">Vamos conversar</span>
          <h2 id="cta-titulo">
            Pronto para planejar <em>sua próxima viagem?</em>
          </h2>
          <p>Fale com um dos nossos especialistas e receba um roteiro pensado para você.</p>

          <div className="final-cta__area" onPointerMove={atrair} onPointerLeave={soltar}>
            <Link ref={botao} to="/reserva" className="btn btn--light btn--lg final-cta__btn">
              Começar agora
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </Reveal>

        <Reveal as="dl" className="final-cta__contacts" delay={160}>
          <div>
            <dt>E-mail</dt>
            <dd>
              <a href="mailto:contato@c3tviagens.com.br">contato@c3tviagens.com.br</a>
            </dd>
          </div>
          <div>
            <dt>Telefone</dt>
            <dd>(31) 0000-0000</dd>
          </div>
          <div>
            <dt>Atendimento</dt>
            <dd>Em todo o Brasil</dd>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export default CTA