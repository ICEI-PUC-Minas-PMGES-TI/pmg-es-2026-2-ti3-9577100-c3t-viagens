import { useCallback, useMemo, useState } from 'react'
import { IdiomaContext } from './idiomaContexto'
import { IDIOMAS, idiomaValido, lerIdioma, localeDo, salvarIdioma } from '../i18n/idiomas'
import { aplicarIdioma, traduzir } from '../i18n/tradutor'

/**
 * Guarda o idioma escolhido (persistido no localStorage, então sobrevive a reinícios) e avisa o
 * tradutor. Componentes que formatam datas/números por conta própria podem usar `locale`.
 */
export function IdiomaProvider({ children }) {
  const [idioma, setIdioma] = useState(lerIdioma)

  const definirIdioma = useCallback((codigo) => {
    if (!idiomaValido(codigo)) return
    salvarIdioma(codigo)
    aplicarIdioma(codigo)
    setIdioma(codigo)
  }, [])

  const valor = useMemo(
    () => ({ idioma, idiomas: IDIOMAS, locale: localeDo(idioma), definirIdioma, t: traduzir }),
    [idioma, definirIdioma],
  )

  return <IdiomaContext.Provider value={valor}>{children}</IdiomaContext.Provider>
}
