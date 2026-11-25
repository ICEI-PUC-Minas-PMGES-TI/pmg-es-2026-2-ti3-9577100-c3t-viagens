/**
 * Idiomas disponíveis no sistema e persistência da escolha.
 *
 * Para incluir um novo idioma (ex.: espanhol):
 *   1. crie `dicionarios/es.js` (mesmo formato de `en.js`);
 *   2. registre-o em `dicionarios/index.js`;
 *   3. adicione uma linha em IDIOMAS abaixo.
 */
export const CHAVE_IDIOMA = 'c3t:idioma'
export const IDIOMA_PADRAO = 'pt-BR'

/** `locale` é usado em Intl/toLocaleDateString (datas por extenso etc.). */
export const IDIOMAS = [
  { codigo: 'pt-BR', rotulo: 'Português', sigla: 'PT', locale: 'pt-BR' },
  { codigo: 'en', rotulo: 'English', sigla: 'EN', locale: 'en-US' },
]

export function idiomaValido(codigo) {
  return IDIOMAS.some((idioma) => idioma.codigo === codigo)
}

/** Lê o idioma salvo; se não houver (ou for inválido), usa o português. */
export function lerIdioma(storage = globalThis.localStorage) {
  try {
    const salvo = storage?.getItem(CHAVE_IDIOMA)
    return idiomaValido(salvo) ? salvo : IDIOMA_PADRAO
  } catch {
    return IDIOMA_PADRAO
  }
}

export function salvarIdioma(codigo, storage = globalThis.localStorage) {
  try {
    storage?.setItem(CHAVE_IDIOMA, codigo)
  } catch {
    // storage indisponível (modo privado etc.): a escolha vale só nesta sessão.
  }
}

/** Locale (para Intl) do idioma informado, ou do idioma salvo. */
export function localeDo(codigo = lerIdioma()) {
  return IDIOMAS.find((idioma) => idioma.codigo === codigo)?.locale ?? 'pt-BR'
}
