import { useContext } from 'react'
import { IdiomaContext } from '../contexts/idiomaContexto'

/** Idioma atual, lista de idiomas, `locale` para Intl, `definirIdioma(codigo)` e `t(texto)`. */
export default function useIdioma() {
  const contexto = useContext(IdiomaContext)
  if (!contexto) {
    throw new Error('useIdioma deve ser usado dentro de <IdiomaProvider>')
  }
  return contexto
}
