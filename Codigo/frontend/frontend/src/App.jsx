import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'
import Chatbot from './components/Chatbot/Chatbot'
import './styles/global.css'

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <Chatbot />
    </BrowserRouter>
  )
}

export default App
