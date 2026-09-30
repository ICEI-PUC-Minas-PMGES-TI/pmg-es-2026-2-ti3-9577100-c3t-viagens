import { Route, Routes } from 'react-router-dom'
import Home from '../pages/Home/Home'
import Reserva from '../pages/Reserva/Reserva'
import Cadastro from '../pages/Cadastro/Cadastro'
import Login from '../pages/Login/Login'
import Area from '../pages/Area/Area'
import Perfil from '../pages/Perfil/Perfil'
import AdminDashboard from '../pages/AdminDashboard/AdminDashboard'
import AdminClientes from '../pages/AdminClientes/AdminClientes'
import AdminReservaNova from '../pages/AdminReservaNova/AdminReservaNova'
import AdminSolicitacoes from '../pages/AdminSolicitacoes/AdminSolicitacoes'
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
      <Route
        path="/area/perfil"
        element={
          <RotaProtegida>
            <Perfil />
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
      <Route path="/admin/clientes" element={<AdminClientes />} />
      <Route path="/admin/reservas/nova" element={<AdminReservaNova />} />
      <Route path="/admin/reservas/solicitacoes" element={<AdminSolicitacoes />} />
    </Routes>
  )
}

export default AppRoutes