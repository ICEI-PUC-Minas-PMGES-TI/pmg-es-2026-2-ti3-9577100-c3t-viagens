import { request } from './api'

export function listarUsuarios({ busca, perfil } = {}) {
  const params = new URLSearchParams()
  if (busca) params.set('busca', busca)
  if (perfil) params.set('perfil', perfil)
  const consulta = params.toString()
  return request(`/api/admin/usuarios${consulta ? `?${consulta}` : ''}`)
}

export function buscarUsuario(id) {
  return request(`/api/admin/usuarios/${id}`)
}

export function cadastrarUsuario(usuario) {
  return request('/api/admin/usuarios', { method: 'POST', body: usuario })
}

export function atualizarUsuario(id, usuario) {
  return request(`/api/admin/usuarios/${id}`, { method: 'PUT', body: usuario })
}

export function desativarUsuario(id) {
  return request(`/api/admin/usuarios/${id}/desativar`, { method: 'PATCH' })
}

export function ativarUsuario(id) {
  return request(`/api/admin/usuarios/${id}/ativar`, { method: 'PATCH' })
}
