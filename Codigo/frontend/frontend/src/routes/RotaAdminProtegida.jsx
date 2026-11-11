import { Navigate, useLocation } from 'react-router-dom'
import { adminEstaAutenticado, getAdminTipo } from '../services/sessao'

/** Protege as rotas do painel (/admin/**): exige administrador/atendente autenticado. */
function RotaAdminProtegida({ children, perfis }) {
  const location = useLocation()

  if (!adminEstaAutenticado()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (perfis && !perfis.includes(getAdminTipo())) {
    return <Navigate to="/admin" replace />
  }

  return children
}

export default RotaAdminProtegida
