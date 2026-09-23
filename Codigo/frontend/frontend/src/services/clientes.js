import { request } from './api'

/** POST /api/clientes */
export function cadastrarCliente(cliente) {
  return request('/api/clientes', { method: 'POST', body: cliente })
}