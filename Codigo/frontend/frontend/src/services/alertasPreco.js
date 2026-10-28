import { request } from './api'

export function criarAlertaPreco(alerta) {
  return request('/api/alertas-preco', { method: 'POST', body: alerta })
}

export function listarAlertasPreco(clienteId) {
  return request(`/api/alertas-preco?clienteId=${encodeURIComponent(clienteId)}`)
}

export function cancelarAlertaPreco(id, clienteId) {
  return request(`/api/alertas-preco/${id}/cancelar?clienteId=${encodeURIComponent(clienteId)}`, { method: 'PATCH' })
}
