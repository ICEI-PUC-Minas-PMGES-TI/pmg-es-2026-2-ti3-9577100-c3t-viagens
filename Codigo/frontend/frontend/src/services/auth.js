import { request } from './api'

/** POST /api/auth/login -> LoginResponseDTO ({ token, clienteId, nome }) */
export function login(email, senha) {
  return request('/api/auth/login', { method: 'POST', body: { email, senha } })
}