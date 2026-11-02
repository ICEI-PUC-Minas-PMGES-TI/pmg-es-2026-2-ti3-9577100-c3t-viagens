import { request, urlDaApi } from './api'

/** GET /api/conteudo-destinos — destinos que têm conteúdo cadastrado: [{ id, destino, fotoUrl }], em ordem alfabética. */
export function listarDestinosComConteudo() {
  return request('/api/conteudo-destinos')
}

/**
 * GET /api/conteudo-destinos/busca?destino= — conteúdo completo do destino (ignora maiúsculas e
 * espaços nas pontas, mas não acentos). Destino sem conteúdo responde 404 (erro.status === 404).
 * Também é o único jeito de ler os textos de um destino para editar (não existe GET por id).
 */
export function buscarConteudoDestino(destino) {
  return request(`/api/conteudo-destinos/busca?destino=${encodeURIComponent(destino)}`)
}

/**
 * POST /api/conteudo-destinos — { destino, requisitosDocumentais, vistos, dicas }.
 * Destino repetido (ignorando maiúsculas) responde 400 no campo "destino".
 */
export function cadastrarConteudoDestino(conteudo) {
  return request('/api/conteudo-destinos', { method: 'POST', body: conteudo })
}

/** PUT /api/conteudo-destinos/{id} — SUBSTITUI os três textos: o que for enviado vazio apaga o texto atual. */
export function atualizarConteudoDestino(id, conteudo) {
  return request(`/api/conteudo-destinos/${id}`, { method: 'PUT', body: conteudo })
}

/** DELETE /api/conteudo-destinos/{id} — responde 204 sem corpo. */
export function excluirConteudoDestino(id) {
  return request(`/api/conteudo-destinos/${id}`, { method: 'DELETE' })
}

/**
 * URL completa da foto de capa para usar em <img src>. `fotoUrl` é o caminho que a API devolve
 * em cada destino (null quando o destino não tem foto); ele já leva ?v= para renovar o cache.
 */
export function urlFotoDestino(fotoUrl) {
  return fotoUrl ? urlDaApi(fotoUrl) : null
}

/** PUT /api/conteudo-destinos/{id}/foto — envia ou troca a foto (File JPG/PNG/WebP, até 5 MB). */
export function enviarFotoDestino(id, arquivo) {
  const dados = new FormData()
  dados.append('foto', arquivo)
  return request(`/api/conteudo-destinos/${id}/foto`, { method: 'PUT', body: dados })
}

/** DELETE /api/conteudo-destinos/{id}/foto — remove a foto de capa. */
export function removerFotoDestino(id) {
  return request(`/api/conteudo-destinos/${id}/foto`, { method: 'DELETE' })
}