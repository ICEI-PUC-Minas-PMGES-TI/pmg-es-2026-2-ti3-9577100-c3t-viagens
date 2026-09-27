import { request } from './api'

/** POST /api/solicitacoes-reserva */
export function criarSolicitacaoReserva(solicitacao) {
  return request('/api/solicitacoes-reserva', { method: 'POST', body: solicitacao })
}

/** GET /api/solicitacoes-reserva?clienteId= */
export function listarSolicitacoesDoCliente(clienteId) {
  return request(`/api/solicitacoes-reserva?clienteId=${clienteId}`)
}
