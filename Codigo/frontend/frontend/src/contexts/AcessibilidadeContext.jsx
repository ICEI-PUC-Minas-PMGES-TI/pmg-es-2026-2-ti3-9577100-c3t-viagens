import { useCallback, useEffect, useMemo, useState } from 'react'
import { AcessibilidadeContext } from './acessibilidadeContexto'
import {
  CHAVE_STORAGE,
  NIVEL_FONTE_MAXIMO,
  PREFERENCIAS_PADRAO,
  aplicarNoDocumento,
  lerPreferencias,
  salvarPreferencias,
} from '../utils/acessibilidade'

const CONSULTA_ESCURO = '(prefers-color-scheme: dark)'
const CONSULTA_CONTRASTE = '(prefers-contrast: more)'

function sistemaPrefereEscuro() {
  return typeof window !== 'undefined' && window.matchMedia(CONSULTA_ESCURO).matches
}

/** Sem escolha salva, respeita "aumentar contraste" do sistema operacional. */
function preferenciasIniciais() {
  const salvas = lerPreferencias(window.localStorage)
  const temEscolhaSalva = window.localStorage.getItem(CHAVE_STORAGE) !== null
  if (!temEscolhaSalva && window.matchMedia(CONSULTA_CONTRASTE).matches) {
    return { ...salvas, contraste: 'alto' }
  }
  return salvas
}

export function AcessibilidadeProvider({ children }) {
  const [prefs, setPrefs] = useState(preferenciasIniciais)
  const [escuroNoSistema, setEscuroNoSistema] = useState(sistemaPrefereEscuro)

  // Acompanha mudança de tema do sistema (relevante quando tema = "sistema").
  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_ESCURO)
    const aoMudar = (evento) => setEscuroNoSistema(evento.matches)
    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  // Aplica no <html> e persiste.
  useEffect(() => {
    aplicarNoDocumento(document, prefs, escuroNoSistema)
    salvarPreferencias(window.localStorage, prefs)
  }, [prefs, escuroNoSistema])

  const definirTema = useCallback((tema) => setPrefs((p) => ({ ...p, tema })), [])
  const definirContraste = useCallback((contraste) => setPrefs((p) => ({ ...p, contraste })), [])
  const aumentarFonte = useCallback(
    () => setPrefs((p) => ({ ...p, fonte: Math.min(p.fonte + 1, NIVEL_FONTE_MAXIMO) })),
    [],
  )
  const diminuirFonte = useCallback(() => setPrefs((p) => ({ ...p, fonte: Math.max(p.fonte - 1, 0) })), [])
  const restaurar = useCallback(() => setPrefs({ ...PREFERENCIAS_PADRAO }), [])

  const valor = useMemo(
    () => ({
      ...prefs,
      escuroAtivo: prefs.tema === 'escuro' || (prefs.tema === 'sistema' && escuroNoSistema),
      definirTema,
      definirContraste,
      aumentarFonte,
      diminuirFonte,
      restaurar,
    }),
    [prefs, escuroNoSistema, definirTema, definirContraste, aumentarFonte, diminuirFonte, restaurar],
  )

  return <AcessibilidadeContext.Provider value={valor}>{children}</AcessibilidadeContext.Provider>
}
