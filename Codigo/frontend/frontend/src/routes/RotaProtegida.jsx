import { Navigate, useLocation } from 'react-router-dom'
import { estaAutenticado } from '../services/sessao'

/** Protege rotas que exigem cliente autenticado (ex.: /area). */
function RotaProtegida({ children }) {
  const location = useLocation()

  if (!estaAutenticado()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return children
}

export default RotaProtegida