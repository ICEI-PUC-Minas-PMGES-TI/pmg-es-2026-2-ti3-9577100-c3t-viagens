import { request } from './api'

/** POST /api/viagens — cadastro de viagem/reserva feito pelo Atendente (UC03). */
export function cadastrarViagem(viagem) {
  return request('/api/viagens', { method: 'POST', body: viagem })
}

/** GET /api/viagens — lista geral, usada futuramente por /admin/reservas. */
export function listarViagens() {
  return request('/api/viagens')
}

/** GET /api/viagens?clienteId= */
export function listarViagensDoCliente(clienteId) {
  return request(`/api/viagens?clienteId=${clienteId}`)
}
