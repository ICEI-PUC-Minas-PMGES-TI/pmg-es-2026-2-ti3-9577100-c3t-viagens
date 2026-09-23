import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Header from '../../components/Header/Header'
import BookingRequest from '../../components/BookingRequest/BookingRequest'
import Footer from '../../components/Footer/Footer'
import './Reserva.css'

function Reserva() {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <>
      <Header />
      <main className="reserva">
        <div className="reserva__top">
          <div className="container reserva__nav">
            <Link to="/" className="reserva__back">
              <span aria-hidden="true">&larr;</span> Voltar para a home
            </Link>
          </div>
        </div>
        <BookingRequest />
      </main>
      <Footer />
    </>
  )
}

export default Reserva
