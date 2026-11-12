import { useContext } from 'react'
import { AcessibilidadeContext } from '../contexts/acessibilidadeContexto'

/** Acesso às preferências de tema, contraste e fonte (e aos seus setters). */
export default function useAcessibilidade() {
  const contexto = useContext(AcessibilidadeContext)
  if (!contexto) {
    throw new Error('useAcessibilidade deve ser usado dentro de <AcessibilidadeProvider>')
  }
  return contexto
}
