import Header from '../../components/Header/Header'
import Hero from '../../components/Hero/Hero'
import Intro from '../../components/Intro/Intro'
import Showcase from '../../components/Showcase/Showcase'
import Process from '../../components/Process/Process'
import Testimonial from '../../components/Testimonial/Testimonial'
import CTA from '../../components/CTA/CTA'
import Footer from '../../components/Footer/Footer'
import './Home.css'

/**
 * Home — narrativa em seis atos, alternando fundo escuro e claro para dar ritmo à rolagem:
 *   Hero (escuro) → Sobre (claro) → Vitrine de destinos (escuro) → Como funciona (claro)
 *   → Depoimentos (azul claro) → CTA + contato (escuro) → Rodapé.
 */
function Home() {
  return (
    <div className="home">
      <a className="home-skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Header />
      <main id="conteudo" tabIndex={-1}>
        <Hero />
        <Intro />
        <Showcase />
        <Process />
        <Testimonial />
        <CTA />
      </main>
      <Footer />
    </div>
  )
}

export default Home