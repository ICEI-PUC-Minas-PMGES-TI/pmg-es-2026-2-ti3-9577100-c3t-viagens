import Header from '../../components/Header/Header'
import Hero from '../../components/Hero/Hero'
import Showcase from '../../components/Showcase/Showcase'
import Intro from '../../components/Intro/Intro'
import Process from '../../components/Process/Process'
import Testimonial from '../../components/Testimonial/Testimonial'
import Footer from '../../components/Footer/Footer'

function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Showcase />
        <Intro />
        <Process />
        <Testimonial />
      </main>
      <Footer />
    </>
  )
}

export default Home