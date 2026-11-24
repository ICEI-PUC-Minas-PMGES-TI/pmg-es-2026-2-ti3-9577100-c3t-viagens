import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import postcssAcessibilidade from './postcss-acessibilidade.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  css: {
    // Habilita "aumentar fonte" e modo escuro/alto contraste (ver o plugin).
    postcss: { plugins: [postcssAcessibilidade()] },
  },
})