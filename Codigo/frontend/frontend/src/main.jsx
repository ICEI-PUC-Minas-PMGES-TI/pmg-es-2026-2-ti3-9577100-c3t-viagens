import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { iniciarTradutor } from './i18n/tradutor'

// Aplica o idioma salvo antes da primeira renderização (evita "piscar" em português).
iniciarTradutor()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
