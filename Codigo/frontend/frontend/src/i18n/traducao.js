/**
 * Motor de tradução (sem DOM): recebe um texto em português e devolve a versão
 * no idioma do dicionário, ou `null` quando não sabe traduzir (aí o texto fica como está).
 *
 * Ordem de tentativas:
 *  1. texto exato;
 *  2. texto exato trocando números por {n} (ex.: "O nome deve ter no máximo 150 caracteres.");
 *  3. composição: o texto é varrido da esquerda para a direita, trocando cada trecho conhecido
 *     (sempre o maior possível). O que sobra precisa ser "neutro" (números, pontuação, nomes
 *     próprios/códigos). Se sobrar palavra comum em português, não traduz — melhor deixar tudo em
 *     português do que misturar os idiomas.
 */

const REGEX_NUMERO = /\d+(?:[.,]\d+)*/g
const REGEX_LETRA = /\p{L}/u
const REGEX_PALAVRA = /^[\p{L}\p{N}_'’-]+/u

function normalizar(texto) {
  return texto.replace(/\s+/g, ' ').trim()
}

/** Pré-processa o dicionário: índice "primeira palavra → chaves", das maiores para as menores. */
export function criarMotor(dicionario) {
  const indice = new Map()
  for (const chave of Object.keys(dicionario)) {
    const inicio = chave.match(REGEX_PALAVRA)?.[0] ?? chave[0]
    if (!inicio) continue
    if (!indice.has(inicio)) indice.set(inicio, [])
    indice.get(inicio).push(chave)
  }
  for (const lista of indice.values()) lista.sort((a, b) => b.length - a.length)

  const cache = new Map()

  function comNumeros(nucleo) {
    const numeros = nucleo.match(REGEX_NUMERO)
    if (!numeros) return null
    const modelo = nucleo.replace(REGEX_NUMERO, '{n}')
    const traduzido = dicionario[modelo]
    if (traduzido === undefined) return null
    let i = 0
    return traduzido.replace(/\{n\}/g, () => numeros[i++] ?? '')
  }

  function compor(nucleo) {
    let saida = ''
    let achou = false
    let i = 0
    while (i < nucleo.length) {
      const anterior = nucleo[i - 1]
      const noInicioDePalavra = i === 0 || !(anterior && REGEX_LETRA.test(anterior))

      if (noInicioDePalavra) {
        const inicio = nucleo.slice(i).match(REGEX_PALAVRA)?.[0] ?? nucleo[i]
        const candidatas = indice.get(inicio)
        const chave = candidatas?.find((c) => {
          if (!nucleo.startsWith(c, i)) return false
          const proximo = nucleo[i + c.length]
          const ultima = c[c.length - 1]
          return !(proximo && REGEX_LETRA.test(ultima) && REGEX_LETRA.test(proximo))
        })
        if (chave) {
          saida += dicionario[chave]
          i += chave.length
          achou = true
          continue
        }
      }

      const palavra = nucleo.slice(i).match(REGEX_PALAVRA)?.[0]
      if (palavra && REGEX_LETRA.test(palavra)) {
        const primeira = palavra.match(REGEX_LETRA)[0]
        const pareceNomeOuCodigo = primeira !== primeira.toLowerCase() || /\d/.test(palavra)
        if (!pareceNomeOuCodigo) return null
        saida += palavra
        i += palavra.length
      } else {
        saida += nucleo[i]
        i += 1
      }
    }
    return achou ? saida : null
  }

  /** Traduz preservando os espaços das pontas (os nós de texto do React costumam tê-los). */
  function traduzir(texto) {
    if (!texto || !REGEX_LETRA.test(texto)) return null
    if (cache.has(texto)) return cache.get(texto)

    const [, antes, miolo, depois] = texto.match(/^(\s*)([\s\S]*?)(\s*)$/)
    const nucleo = normalizar(miolo)
    const resultado = dicionario[nucleo] ?? comNumeros(nucleo) ?? compor(nucleo)
    const final = resultado == null ? null : `${antes}${resultado}${depois}`

    if (cache.size > 5000) cache.clear()
    cache.set(texto, final)
    return final
  }

  return { traduzir }
}
