import { DICIONARIOS } from './dicionarios'
import { IDIOMA_PADRAO, lerIdioma, localeDo } from './idiomas'
import { criarMotor } from './traducao'

/**
 * Tradutor da interface. As telas continuam escritas em português; este módulo troca os textos
 * já renderizados (e os atributos placeholder/title/aria-label/alt) pelo idioma escolhido e
 * continua observando o DOM, então telas que carregam dados depois (listas, mensagens de erro,
 * modais) também são traduzidas. O texto original é guardado, e por isso voltar para o português
 * restaura tudo exatamente como estava.
 *
 * Para impedir a tradução de um trecho (nomes, códigos), use `translate="no"` no elemento.
 */

const ATRIBUTOS = ['placeholder', 'title', 'aria-label', 'alt', 'aria-description']
const SELETOR_ATRIBUTOS = ATRIBUTOS.map((a) => `[${a}]`).join(',')
const TAGS_IGNORADAS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE'])

const motores = new Map()
const textos = new WeakMap() // nó de texto -> { original, atual }
const atributos = new WeakMap() // elemento -> Map(atributo -> { original, atual })

let idiomaAtual = IDIOMA_PADRAO
let motorAtual = null
let observador = null

function motorDe(codigo) {
  if (!DICIONARIOS[codigo]) return null
  if (!motores.has(codigo)) motores.set(codigo, criarMotor(DICIONARIOS[codigo]))
  return motores.get(codigo)
}

/** Traduz um texto solto (útil para alert(), PDFs etc.). Sem tradução, devolve o próprio texto. */
export function traduzir(texto) {
  return motorAtual?.traduzir(texto) ?? texto
}

function ignorado(elemento) {
  for (let el = elemento; el; el = el.parentElement) {
    if (TAGS_IGNORADAS.has(el.tagName)) return true
    if (el.getAttribute?.('translate') === 'no' || el.classList?.contains('notranslate')) return true
  }
  return false
}

function traduzirTexto(no) {
  if (ignorado(no.parentElement)) return
  const valor = no.nodeValue
  const registro = textos.get(no)
  // Se o texto ainda é o que nós colocamos, o original é o guardado; senão o React escreveu algo novo.
  const original = registro && valor === registro.atual ? registro.original : valor
  const novo = motorAtual?.traduzir(original) ?? original
  if (novo !== valor) no.nodeValue = novo
  textos.set(no, { original, atual: novo })
}

function traduzirAtributo(elemento, nome) {
  if (!elemento.hasAttribute(nome) || ignorado(elemento)) return
  const valor = elemento.getAttribute(nome)
  let mapa = atributos.get(elemento)
  if (!mapa) atributos.set(elemento, (mapa = new Map()))
  const registro = mapa.get(nome)
  const original = registro && valor === registro.atual ? registro.original : valor
  const novo = motorAtual?.traduzir(original) ?? original
  if (novo !== valor) elemento.setAttribute(nome, novo)
  mapa.set(nome, { original, atual: novo })
}

function percorrer(raiz) {
  if (raiz.nodeType === Node.TEXT_NODE) {
    traduzirTexto(raiz)
    return
  }
  if (raiz.nodeType !== Node.ELEMENT_NODE && raiz.nodeType !== Node.DOCUMENT_NODE) return

  const caminhante = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
  for (let no = caminhante.nextNode(); no; no = caminhante.nextNode()) traduzirTexto(no)

  if (raiz.nodeType === Node.ELEMENT_NODE && raiz.matches(SELETOR_ATRIBUTOS)) {
    ATRIBUTOS.forEach((nome) => traduzirAtributo(raiz, nome))
  }
  raiz.querySelectorAll?.(SELETOR_ATRIBUTOS).forEach((el) => {
    ATRIBUTOS.forEach((nome) => traduzirAtributo(el, nome))
  })
}

function aoMutar(registros) {
  for (const registro of registros) {
    if (registro.type === 'childList') {
      registro.addedNodes.forEach(percorrer)
    } else if (registro.type === 'characterData') {
      traduzirTexto(registro.target)
    } else if (registro.type === 'attributes') {
      traduzirAtributo(registro.target, registro.attributeName)
    }
  }
}

function traduzirTitulo() {
  const titulo = document.querySelector('title')
  if (titulo?.firstChild) traduzirTexto(titulo.firstChild)
}

/** Troca o idioma da interface (e re-traduz a tela atual). */
export function aplicarIdioma(codigo) {
  idiomaAtual = codigo
  motorAtual = motorDe(codigo)
  document.documentElement.lang = localeDo(codigo)
  percorrer(document.body)
  traduzirTitulo()
}

export function idiomaDoTradutor() {
  return idiomaAtual
}

/**
 * Liga o tradutor com o idioma salvo. Chamar uma vez, antes de renderizar o React
 * (assim a primeira tela já aparece traduzida, sem "piscar" em português).
 */
export function iniciarTradutor() {
  if (observador) return
  aplicarIdioma(lerIdioma())
  observador = new MutationObserver(aoMutar)
  observador.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATRIBUTOS,
  })
}
