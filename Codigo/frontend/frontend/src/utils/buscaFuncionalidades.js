import { FUNCIONALIDADES } from '../data/funcionalidades'

/** Minúsculas, sem acentos e sem espaços repetidos: "Cotação " -> "cotacao". */
export function normalizarBusca(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Funcionalidades que o perfil informado pode abrir. */
export function funcionalidadesDoPerfil(perfil, catalogo = FUNCIONALIDADES) {
  return catalogo.filter((item) => item.perfis.includes(perfil))
}

/**
 * Pontuação de um item para os termos digitados (0 = não combina).
 * Todos os termos precisam aparecer em algum lugar do item (título, seção,
 * descrição ou palavras-chave); título e palavras-chave pesam mais.
 */
function pontuar(item, termos) {
  const titulo = normalizarBusca(item.titulo)
  const palavras = (item.palavras ?? []).map(normalizarBusca)
  const secao = normalizarBusca(item.secao)
  const descricao = normalizarBusca(item.descricao)

  let total = 0
  for (const termo of termos) {
    let pontos = 0
    if (titulo === termo) pontos = 100
    else if (titulo.startsWith(termo)) pontos = 80
    else if (titulo.split(' ').some((palavra) => palavra.startsWith(termo))) pontos = 65
    else if (titulo.includes(termo)) pontos = 50
    else if (palavras.some((palavra) => palavra === termo)) pontos = 45
    else if (palavras.some((palavra) => palavra.startsWith(termo))) pontos = 35
    else if (palavras.some((palavra) => palavra.includes(termo))) pontos = 25
    else if (secao.includes(termo)) pontos = 15
    else if (descricao.includes(termo)) pontos = 10

    if (pontos === 0) return 0
    total += pontos
  }
  return total
}

/**
 * Busca funcionalidades do perfil. Sem texto, devolve as primeiras sugestões
 * (na ordem do catálogo). Com texto, ordena por relevância.
 */
export function buscarFuncionalidades(perfil, consulta, { limite = 8, catalogo = FUNCIONALIDADES } = {}) {
  const disponiveis = funcionalidadesDoPerfil(perfil, catalogo)
  const termos = normalizarBusca(consulta).split(' ').filter(Boolean)

  if (termos.length === 0) return disponiveis.slice(0, limite)

  return disponiveis
    .map((item, ordem) => ({ item, ordem, pontos: pontuar(item, termos) }))
    .filter(({ pontos }) => pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem)
    .slice(0, limite)
    .map(({ item }) => item)
}
