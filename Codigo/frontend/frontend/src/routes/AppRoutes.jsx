import { Route, Routes } from 'react-router-dom'
import Home from '../pages/Home/Home'
import Reserva from '../pages/Reserva/Reserva'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/reserva" element={<Reserva />} />
    </Routes>
  )
}

export default AppRoutes
