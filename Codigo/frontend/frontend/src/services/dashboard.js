import { request } from './api'

/** GET /api/dashboard/resumo?meses= — KPIs, séries e listas calculados a partir do banco. */
export function buscarResumoDashboard(meses = 6) {
  return request(`/api/dashboard/resumo?meses=${meses}`)
}
