import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'
import Chatbot from './components/Chatbot/Chatbot'
import MenuAcessibilidade from './components/Acessibilidade/MenuAcessibilidade'
import { AcessibilidadeProvider } from './contexts/AcessibilidadeContext'
import { IdiomaProvider } from './contexts/IdiomaContext'
import './styles/global.css'

function App() {
  return (
    <IdiomaProvider>
      <AcessibilidadeProvider>
        <BrowserRouter>
          <AppRoutes />
          <MenuAcessibilidade />
          <Chatbot />
        </BrowserRouter>
      </AcessibilidadeProvider>
    </IdiomaProvider>
  )
}

export default App