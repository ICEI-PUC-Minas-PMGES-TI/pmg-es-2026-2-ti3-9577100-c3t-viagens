import { Route, Routes } from 'react-router-dom'
import Home from '../pages/Home/Home'
import Reserva from '../pages/Reserva/Reserva'
import Cadastro from '../pages/Cadastro/Cadastro'
import Login from '../pages/Login/Login'
import Area from '../pages/Area/Area'
import AdminDashboard from '../pages/AdminDashboard/AdminDashboard'
import RotaProtegida from './RotaProtegida'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/reserva" element={<Reserva />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/area"
        element={
          <RotaProtegida>
            <Area />
          </RotaProtegida>
        }
      />
      {/*
        Rota provisoriamente aberta: o módulo GestaoAdministrativa (login do
        admin/equipe) do diagrama de classes ainda não existe no backend.
        Quando existir, proteger esta rota com o equivalente de RotaProtegida
        para o admin.
      */}
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  )
}

export default AppRoutes