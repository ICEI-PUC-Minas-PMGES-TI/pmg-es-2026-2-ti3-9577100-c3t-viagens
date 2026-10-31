import { request } from './api'

/** POST /api/clientes */
export function cadastrarCliente(cliente) {
  return request('/api/clientes', { method: 'POST', body: cliente })
}

/** GET /api/clientes — usado pela Lista de Clientes do painel Admin. */
export function listarClientes() {
  return request('/api/clientes')
}

/** GET /api/clientes/{id} */
export function buscarClientePorId(id) {
  return request(`/api/clientes/${id}`)
}

/** PUT /api/clientes/{id} — nome/email/telefone obrigatórios; senha é opcional (mantém a atual se vazia). */
export function atualizarCliente(id, cliente) {
  return request(`/api/clientes/${id}`, { method: 'PUT', body: cliente })
}

/** DELETE /api/clientes/{id} */
export function excluirCliente(id) {
  return request(`/api/clientes/${id}`, { method: 'DELETE' })
}

export function cadastrarClienteInterno(cliente) {
  return request('/api/clientes/interno', { method: 'POST', body: cliente })
}
