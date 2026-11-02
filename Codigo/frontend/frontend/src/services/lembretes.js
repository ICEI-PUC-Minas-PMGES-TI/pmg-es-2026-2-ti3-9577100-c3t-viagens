import { request } from './api'

export function listarLembretesCheckin(status) {
  const consulta = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/api/lembretes-checkin${consulta}`)
}
