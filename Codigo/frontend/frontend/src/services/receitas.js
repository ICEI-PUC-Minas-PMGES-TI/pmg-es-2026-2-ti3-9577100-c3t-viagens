import { request } from './api'

export function buscarResumoReceitas(ano) {
  const consulta = ano ? `?ano=${encodeURIComponent(ano)}` : ''
  return request(`/api/receitas/resumo${consulta}`)
}
