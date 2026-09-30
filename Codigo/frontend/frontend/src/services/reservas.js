import { request } from './api'

/** POST /api/solicitacoes-reserva */
export function criarSolicitacaoReserva(solicitacao) {
  return request('/api/solicitacoes-reserva', { method: 'POST', body: solicitacao })
}

/** GET /api/solicitacoes-reserva?clienteId= */
export function listarSolicitacoesDoCliente(clienteId) {
  return request(`/api/solicitacoes-reserva?clienteId=${clienteId}`)
}

/**
 * PUT /api/solicitacoes-reserva/{id}
 * Mesmo corpo do POST: { clienteId, destino, dataIda, dataVolta, numPassageiros, observacoes }.
 * O backend regrava o clienteId com o valor enviado, entao ele deve ser sempre informado
 * (senao a solicitacao deixa de aparecer na lista do cliente). O status nao e alterado.
 */
export function atualizarSolicitacaoReserva(id, solicitacao) {
  return request(`/api/solicitacoes-reserva/${id}`, { method: 'PUT', body: solicitacao })
}

/** DELETE /api/solicitacoes-reserva/{id} — responde 204 sem corpo. */
export function excluirSolicitacaoReserva(id) {
  return request(`/api/solicitacoes-reserva/${id}`, { method: 'DELETE' })
}