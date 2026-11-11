import { request } from './api'

export function listarFornecedores() {
  return request('/api/fornecedores')
}

export function buscarFornecedor(id) {
  return request(`/api/fornecedores/${id}`)
}

export function cadastrarFornecedor(fornecedor) {
  return request('/api/fornecedores', { method: 'POST', body: fornecedor })
}

export function atualizarFornecedor(id, fornecedor) {
  return request(`/api/fornecedores/${id}`, { method: 'PUT', body: fornecedor })
}

export function alterarFornecedorAtivo(id, ativo) {
  return request(`/api/fornecedores/${id}/ativo`, { method: 'PATCH', body: { ativo } })
}

export function buscarFornecedoresSimilares(nome, ignorarId) {
  const consulta = new URLSearchParams({ nome })
  if (ignorarId != null) consulta.set('ignorarId', String(ignorarId))
  return request(`/api/fornecedores/similares?${consulta.toString()}`)
}
