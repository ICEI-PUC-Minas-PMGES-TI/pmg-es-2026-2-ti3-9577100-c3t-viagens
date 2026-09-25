import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import BookingRequest from '../../components/BookingRequest/BookingRequest'
import { encerrarSessao, estaAutenticado, getClienteNome } from '../../services/sessao'

function Reserva() {
  const navigate = useNavigate()
  const autenticado = estaAutenticado()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const sair = () => {
    encerrarSessao()
    navigate('/')
  }

  return (
    <ClienteLayout
      nome={getClienteNome()}
      activeKey="reserva"
      eyebrow="Solicitação de reserva"
      title="Monte sua cotação"
      subtitle="Preencha os campos abaixo e nossa equipe prepara um roteiro com as melhores opções para as suas datas."
      actions={
        autenticado && (
          <button type="button" className="btn btn--outline cliente__btn" onClick={sair}>
            Sair da conta
          </button>
        )
      }
    >
      <BookingRequest />
    </ClienteLayout>
  )
}

export default Reserva