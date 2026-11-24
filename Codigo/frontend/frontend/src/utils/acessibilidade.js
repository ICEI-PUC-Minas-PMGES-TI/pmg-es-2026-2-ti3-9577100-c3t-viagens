/**
 * Preferências de acessibilidade (tema, contraste e tamanho da fonte).
 * Funções puras: não dependem do React, o que facilita o teste.
 */

export const CHAVE_STORAGE = 'c3t:acessibilidade'

export const TEMAS = ['sistema', 'claro', 'escuro']
export const CONTRASTES = ['normal', 'alto']

/** Escalas aplicadas sobre todos os font-size (ver postcss-acessibilidade.js). */
export const ESCALAS_FONTE = [1, 1.125, 1.25, 1.5]
export const NIVEL_FONTE_MAXIMO = ESCALAS_FONTE.length - 1

export const PREFERENCIAS_PADRAO = Object.freeze({
  tema: 'sistema',
  contraste: 'normal',
  fonte: 0,
})

/** Garante valores válidos, mesmo que o storage tenha sido alterado à mão. */
export function normalizar(bruto) {
  const base = bruto && typeof bruto === 'object' ? bruto : {}
  const fonte = Number.isInteger(base.fonte) ? base.fonte : 0
  return {
    tema: TEMAS.includes(base.tema) ? base.tema : PREFERENCIAS_PADRAO.tema,
    contraste: CONTRASTES.includes(base.contraste) ? base.contraste : PREFERENCIAS_PADRAO.contraste,
    fonte: Math.min(Math.max(fonte, 0), NIVEL_FONTE_MAXIMO),
  }
}

export function lerPreferencias(storage) {
  try {
    const texto = storage?.getItem(CHAVE_STORAGE)
    return texto ? normalizar(JSON.parse(texto)) : { ...PREFERENCIAS_PADRAO }
  } catch {
    return { ...PREFERENCIAS_PADRAO }
  }
}

export function salvarPreferencias(storage, prefs) {
  try {
    storage?.setItem(CHAVE_STORAGE, JSON.stringify(normalizar(prefs)))
    return true
  } catch {
    return false // modo privado / storage cheio: apenas não persiste
  }
}

/** 'sistema' segue o sistema operacional; os demais são escolha explícita. */
export function temaEfetivo(tema, sistemaPrefereEscuro) {
  if (tema === 'escuro') return 'dark'
  if (tema === 'claro') return 'light'
  return sistemaPrefereEscuro ? 'dark' : 'light'
}

export function escalaDaFonte(nivel) {
  return ESCALAS_FONTE[normalizar({ fonte: nivel }).fonte]
}

export function percentualDaFonte(nivel) {
  return `${Math.round(escalaDaFonte(nivel) * 100)}%`
}

/**
 * Grava as preferências no <html>:
 *   data-theme="light|dark"   data-contrast="normal|high"   --font-scale
 */
export function aplicarNoDocumento(doc, prefs, sistemaPrefereEscuro) {
  const p = normalizar(prefs)
  const raiz = doc.documentElement
  raiz.setAttribute('data-theme', temaEfetivo(p.tema, sistemaPrefereEscuro))
  raiz.setAttribute('data-contrast', p.contraste === 'alto' ? 'high' : 'normal')
  raiz.style.setProperty('--font-scale', String(escalaDaFonte(p.fonte)))
}