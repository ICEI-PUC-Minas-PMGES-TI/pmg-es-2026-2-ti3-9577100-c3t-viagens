import { Navigate, useLocation } from 'react-router-dom'
import { adminEstaAutenticado } from '../services/sessao'

/** Protege as rotas do painel (/admin/**): exige administrador/atendente autenticado. */
function RotaAdminProtegida({ children }) {
  const location = useLocation()

  if (!adminEstaAutenticado()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return children
}

export default RotaAdminProtegida
