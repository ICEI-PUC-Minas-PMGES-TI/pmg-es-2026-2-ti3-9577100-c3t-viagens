import { Route, Routes } from 'react-router-dom'
import Home from '../pages/Home/Home'
import Reserva from '../pages/Reserva/Reserva'
import Cadastro from '../pages/Cadastro/Cadastro'
import Login from '../pages/Login/Login'
import RecuperarSenha from '../pages/RecuperarSenha/RecuperarSenha'
import Area from '../pages/Area/Area'
import Perfil from '../pages/Perfil/Perfil'
import Vouchers from '../pages/Vouchers/Vouchers'
import MinhasViagens from '../pages/MinhasViagens/MinhasViagens'
import Destinos from '../pages/Destinos/Destinos'
import Pacotes from '../pages/Pacotes/Pacotes'
import AdminDashboard from '../pages/AdminDashboard/AdminDashboard'
import AdminClientes from '../pages/AdminClientes/AdminClientes'
import AdminUsuarios from '../pages/AdminUsuarios/AdminUsuarios'
import AdminReservaNova from '../pages/AdminReservaNova/AdminReservaNova'
import AdminViagens from '../pages/AdminViagens/AdminViagens'
import AdminComissao from '../pages/AdminComissao/AdminComissao'
import AdminSolicitacoes from '../pages/AdminSolicitacoes/AdminSolicitacoes'
import AdminVouchers from '../pages/AdminVouchers/AdminVouchers'
import AdminDestinos from '../pages/AdminDestinos/AdminDestinos'
import AdminPacotes from '../pages/AdminPacotes/AdminPacotes'
import AdminFinanceiro from '../pages/AdminFinanceiro/AdminFinanceiro'
import AdminReceitas from '../pages/AdminReceitas/AdminReceitas'
import AdminRelatorios from '../pages/AdminRelatorios/AdminRelatorios'
import AdminLembretes from '../pages/AdminLembretes/AdminLembretes'
import AdminCotacao from '../pages/AdminCotacao/AdminCotacao'
import AlertasPreco from '../pages/AlertasPreco/AlertasPreco'
import AdminFornecedores from '../pages/AdminFornecedores/AdminFornecedores'
import RotaProtegida from './RotaProtegida'
import RotaAdminProtegida from './RotaAdminProtegida'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/reserva" element={<Reserva />} />
      <Route path="/destinos" element={<Destinos />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/login" element={<Login />} />
      <Route path="/recuperar-senha" element={<RecuperarSenha />} />
      <Route
        path="/area"
        element={
          <RotaProtegida>
            <Area />
          </RotaProtegida>
        }
      />
      <Route
        path="/area/viagens"
        element={
          <RotaProtegida>
            <MinhasViagens />
          </RotaProtegida>
        }
      />
      <Route
        path="/area/vouchers"
        element={
          <RotaProtegida>
            <Vouchers />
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
        Painel administrativo: exige login de administrador/atendente (entra
        pela mesma tela /login). Atenção: isto controla o acesso às TELAS; no
        backend, os endpoints /api/** só validam o token e o perfil quando
        AUTORIZACAO_ATIVA=true.
      */}
      <Route
        path="/admin"
        element={
          <RotaAdminProtegida>
            <AdminDashboard />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/clientes"
        element={
          <RotaAdminProtegida>
            <AdminClientes />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/usuarios"
        element={
          <RotaAdminProtegida perfis={['ADMINISTRADOR']}>
            <AdminUsuarios />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/reservas/nova"
        element={
          <RotaAdminProtegida>
            <AdminReservaNova />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/reservas/viagens"
        element={
          <RotaAdminProtegida>
            <AdminViagens />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/reservas/viagens/:viagemId/comissao"
        element={
          <RotaAdminProtegida>
            <AdminComissao />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/reservas/solicitacoes"
        element={
          <RotaAdminProtegida>
            <AdminSolicitacoes />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/reservas/vouchers"
        element={
          <RotaAdminProtegida>
            <AdminVouchers />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/destinos"
        element={
          <RotaAdminProtegida>
            <AdminDestinos />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/financeiro"
        element={
          <RotaAdminProtegida perfis={['ADMINISTRADOR']}>
            <AdminFinanceiro />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/receitas"
        element={
          <RotaAdminProtegida perfis={['ADMINISTRADOR']}>
            <AdminReceitas />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/relatorios"
        element={
          <RotaAdminProtegida perfis={['ADMINISTRADOR']}>
            <AdminRelatorios />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/lembretes-checkin"
        element={
          <RotaAdminProtegida>
            <AdminLembretes />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/admin/reservas/cotacao"
        element={
          <RotaAdminProtegida>
            <AdminCotacao />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/area/pacotes"
        element={
          <RotaProtegida>
            <Pacotes />
          </RotaProtegida>
        }
      />
      <Route
        path="/admin/pacotes"
        element={
          <RotaAdminProtegida>
            <AdminPacotes />
          </RotaAdminProtegida>
        }
      />
      <Route
        path="/area/alertas"
        element={
          <RotaProtegida>
            <AlertasPreco />
          </RotaProtegida>
        }
      />
      <Route
        path="/admin/fornecedores"
        element={
          <RotaAdminProtegida>
            <AdminFornecedores />
          </RotaAdminProtegida>
        }
      />
    </Routes>
  )
}

export default AppRoutes