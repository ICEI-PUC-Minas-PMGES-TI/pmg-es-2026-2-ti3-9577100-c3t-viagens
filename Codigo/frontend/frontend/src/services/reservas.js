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
 * O backend preserva o cliente original; omita clienteId na edicao.
 * Apenas solicitacoes pendentes ou em analise podem ser editadas.
 */
export function atualizarSolicitacaoReserva(id, solicitacao) {
  return request(`/api/solicitacoes-reserva/${id}`, { method: 'PUT', body: solicitacao })
}

/** DELETE /api/solicitacoes-reserva/{id} — responde 204 sem corpo. */
export function excluirSolicitacaoReserva(id) {
  return request(`/api/solicitacoes-reserva/${id}`, { method: 'DELETE' })
}

/**
 * PATCH /api/solicitacoes-reserva/{id}/status — tarefa do admin.
 * O corpo e o proprio nome do enum como string JSON (o controller usa
 * @RequestBody StatusSolicitacao), ex.: "EM_ANALISE".
 * Valores aceitos: EM_ANALISE (somente a partir de PENDENTE) e CANCELADA.
 * A confirmacao exige POST /{id}/confirmacao com os dados completos da viagem.
 */
export function atualizarStatusSolicitacao(id, status) {
  return request(`/api/solicitacoes-reserva/${id}/status`, { method: 'PATCH', body: status })
}

export function buscarSolicitacaoReserva(id) {
  return request(`/api/solicitacoes-reserva/${id}`)
}

/** Cria a viagem e confirma a solicitacao em uma unica operacao. */
export function confirmarSolicitacaoReserva(id, viagem) {
  return request(`/api/solicitacoes-reserva/${id}/confirmacao`, { method: 'POST', body: viagem })
}
