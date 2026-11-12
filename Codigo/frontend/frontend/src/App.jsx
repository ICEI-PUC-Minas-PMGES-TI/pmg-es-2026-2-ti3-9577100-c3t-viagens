import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'
import Chatbot from './components/Chatbot/Chatbot'
import MenuAcessibilidade from './components/Acessibilidade/MenuAcessibilidade'
import { AcessibilidadeProvider } from './contexts/AcessibilidadeContext'
import './styles/global.css'

function App() {
  return (
    <AcessibilidadeProvider>
      <BrowserRouter>
        <AppRoutes />
        <MenuAcessibilidade />
        <Chatbot />
      </BrowserRouter>
    </AcessibilidadeProvider>
  )
}

export default App