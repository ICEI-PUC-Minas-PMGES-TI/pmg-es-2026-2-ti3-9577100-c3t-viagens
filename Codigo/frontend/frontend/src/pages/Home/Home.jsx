import Header from '../../components/Header/Header'
import Hero from '../../components/Hero/Hero'
import Intro from '../../components/Intro/Intro'
import Destinations from '../../components/Destinations/Destinations'
import Process from '../../components/Process/Process'
import Testimonial from '../../components/Testimonial/Testimonial'
import CTA from '../../components/CTA/CTA'
import Footer from '../../components/Footer/Footer'

function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Intro />
        <Destinations />
        <Process />
        <Testimonial />
        <CTA />
      </main>
      <Footer />
    </>
  )
}

export default Home
