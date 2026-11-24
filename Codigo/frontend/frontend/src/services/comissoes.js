import { request } from './api'
import { viagemIdValido } from '../utils/comissao'

function caminhoDaViagem(viagemId) {
  if (!viagemIdValido(viagemId)) {
    throw new Error('Viagem não encontrada.')
  }
  return `/api/comissoes/viagem/${Number(viagemId)}`
}

export async function consultarComissao(viagemId) {
  return request(caminhoDaViagem(viagemId))
}

export async function calcularComissao(viagemId, responsavel) {
  return request(`${caminhoDaViagem(viagemId)}/calcular`, { method: 'POST', body: { responsavel } })
}

export async function ajustarComissao(viagemId, ajuste) {
  return request(`${caminhoDaViagem(viagemId)}/ajuste`, { method: 'POST', body: ajuste })
}
