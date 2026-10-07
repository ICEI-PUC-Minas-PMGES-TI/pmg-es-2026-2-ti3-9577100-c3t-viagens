import { request } from './api'

/** POST /api/viagens — cadastro de viagem/reserva feito pelo Atendente (UC03). */
export function cadastrarViagem(viagem) {
  return request('/api/viagens', { method: 'POST', body: viagem })
}

/** GET /api/viagens — lista geral, usada por /admin/reservas/nova. */
export function listarViagens() {
  return request('/api/viagens')
}

/** GET /api/viagens?clienteId= */
export function listarViagensDoCliente(clienteId) {
  return request(`/api/viagens?clienteId=${clienteId}`)
}

/** GET /api/viagens/{id} — 404 se a viagem não existir. */
export function buscarViagemPorId(id) {
  return request(`/api/viagens/${id}`)
}

/**
 * PUT /api/viagens/{id} — edita a viagem. O cliente da viagem não muda
 * (clienteId pode ser omitido) e viagem CANCELADA não pode ser editada.
 */
export function atualizarViagem(id, viagem) {
  return request(`/api/viagens/${id}`, { method: 'PUT', body: viagem })
}

/**
 * PATCH /api/viagens/{id}/cancelar — cancela a viagem (status CANCELADA).
 * O backend não tem DELETE para viagens: o registro continua no histórico do
 * cliente. É o que a tela usa no botão "Excluir".
 */
export function cancelarViagem(id) {
  return request(`/api/viagens/${id}/cancelar`, { method: 'PATCH' })
}

/** Apelido de cancelarViagem, para o botão "Excluir" da tabela. */
export const excluirViagem = cancelarViagem