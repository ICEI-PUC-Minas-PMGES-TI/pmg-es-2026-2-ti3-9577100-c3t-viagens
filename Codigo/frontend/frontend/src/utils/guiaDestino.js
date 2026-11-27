/**
 * Regras puras do "guia de viagem" do destino (modal da tela do cliente).
 * Ficam fora do componente para serem testadas sem navegador (tests/guiaDestino.test.js).
 */

const MARCADOR_DE_ITEM = /^[-•*–]\s+(.*)$/

/**
 * Quebra o texto cadastrado pelo admin em blocos. Linhas que começam com "-", "•", "*" ou "–" viram
 * itens de uma lista (linhas seguidas formam a mesma lista); as demais linhas viram parágrafos.
 * O resultado é sempre texto puro: quem renderiza nunca deve tratá-lo como HTML.
 */
export function separarBlocos(texto) {
  const blocos = []
  String(texto ?? '')
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter(Boolean)
    .forEach((linha) => {
      const item = linha.match(MARCADOR_DE_ITEM)
      const ultimo = blocos[blocos.length - 1]
      if (item && ultimo?.tipo === 'lista') ultimo.itens.push(item[1])
      else if (item) blocos.push({ tipo: 'lista', itens: [item[1]] })
      else blocos.push({ tipo: 'paragrafo', texto: linha })
    })
  return blocos
}

/** Todos os itens de lista dos blocos, na ordem em que aparecem (base do checklist de documentos). */
export function itensDeLista(blocos) {
  return blocos.flatMap((bloco) => (bloco.tipo === 'lista' ? bloco.itens : []))
}

/** Quantos itens do checklist já foram conferidos (ignora marcas de itens que o admin removeu depois). */
export function contarConferidos(itens, conferidos) {
  const marcados = new Set(conferidos)
  return itens.filter((item) => marcados.has(item)).length
}

/** Percentual (0 a 100) de itens conferidos; 0 quando não há itens. */
export function percentualConferido(itens, conferidos) {
  return itens.length === 0 ? 0 : Math.round((contarConferidos(itens, conferidos) / itens.length) * 100)
}

/** Chave de armazenamento do checklist: uma por destino, sem diferenciar maiúsculas nem espaços nas pontas. */
export function chaveChecklist(destino) {
  return `c3t:checklist:${String(destino ?? '').trim().toLowerCase()}`
}

/** Liga ou desliga um item na lista de conferidos, sem alterar a lista recebida. */
export function alternarConferido(conferidos, item) {
  return conferidos.includes(item) ? conferidos.filter((atual) => atual !== item) : [...conferidos, item]
}
