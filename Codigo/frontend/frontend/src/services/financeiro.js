import { request } from './api'

export function listarClientesFinanceiro() {
  return request('/api/financeiro/clientes')
}

export function buscarPagamentoDaViagem(viagemId) {
  return request(`/api/financeiro/viagens/${viagemId}/pagamento`)
}

export function salvarPagamento(viagemId, pagamento) {
  return request(`/api/financeiro/viagens/${viagemId}/pagamento`, { method: 'PUT', body: pagamento })
}
