import { request } from './api'

export function consultarCotacao(consulta) {
  return request('/api/cotacoes/consultar', { method: 'POST', body: consulta })
}
