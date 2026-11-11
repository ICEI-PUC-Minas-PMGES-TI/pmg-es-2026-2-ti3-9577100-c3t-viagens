import { request } from './api'
import { montarConsulta } from '../utils/relatorios'

export function buscarRelatorioGerencial(filtros) {
  return request(`/api/relatorios/gerencial${montarConsulta(filtros)}`)
}

export function buscarOpcoesRelatorio() {
  return request('/api/relatorios/opcoes')
}
