import { normalizarValorDigitado } from './financeiro.js'
import { dataValida, hoje, validarValor } from './viagem.js'

export const MAX_LOCAL = 120
export const DIAS_MAXIMOS_VALIDADE = 365

export const ROTULO_ALERTA = {
  ATIVO: 'Ativo',
  ATINGIDO: 'Meta atingida',
  EXPIRADO: 'Expirado',
  CANCELADO: 'Cancelado',
}

const TOM_ALERTA = {
  ATIVO: 'confirmada',
  ATINGIDO: 'em_analise',
  EXPIRADO: 'neutral',
  CANCELADO: 'cancelada',
}

export function tomDoAlerta(status) {
  return TOM_ALERTA[status] ?? 'neutral'
}

export function formAlertaVazio() {
  return { origem: '', destino: '', valorMeta: '', validade: '' }
}

export function somarDias(dataIso, dias) {
  const [ano, mes, dia] = dataIso.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes - 1, dia + dias))
  return data.toISOString().slice(0, 10)
}

export function limiteDaValidade(dataDeHoje = hoje()) {
  return somarDias(dataDeHoje, DIAS_MAXIMOS_VALIDADE)
}

export function validarAlerta(form, dataDeHoje = hoje()) {
  const erros = {}
  const origem = String(form.origem ?? '').trim()
  const destino = String(form.destino ?? '').trim()

  if (!origem) {
    erros.origem = 'Informe a origem.'
  } else if (origem.length > MAX_LOCAL) {
    erros.origem = `A origem deve ter no máximo ${MAX_LOCAL} caracteres.`
  }

  if (!destino) {
    erros.destino = 'Informe o destino.'
  } else if (destino.length > MAX_LOCAL) {
    erros.destino = `O destino deve ter no máximo ${MAX_LOCAL} caracteres.`
  } else if (origem && destino.toLowerCase() === origem.toLowerCase()) {
    erros.destino = 'O destino deve ser diferente da origem.'
  }

  const erroValor = validarValor(normalizarValorDigitado(form.valorMeta))
  if (erroValor) erros.valorMeta = erroValor.replace('valor da viagem', 'valor da meta')

  if (!form.validade) {
    erros.validade = 'Informe até quando o alerta deve valer.'
  } else if (!dataValida(form.validade)) {
    erros.validade = 'Informe uma data de validade válida.'
  } else if (form.validade < dataDeHoje) {
    erros.validade = 'A validade não pode ser anterior a hoje.'
  } else if (form.validade > limiteDaValidade(dataDeHoje)) {
    erros.validade = `A validade pode ser de no máximo ${DIAS_MAXIMOS_VALIDADE} dias a partir de hoje.`
  }

  return erros
}

export function montarAlerta(form, clienteId) {
  return {
    clienteId,
    origem: String(form.origem ?? '').trim(),
    destino: String(form.destino ?? '').trim(),
    valorMeta: Number(normalizarValorDigitado(form.valorMeta)),
    validade: form.validade,
  }
}

export function podeCancelar(alerta) {
  return alerta.status === 'ATIVO'
}

export function contarAtivos(alertas) {
  return (alertas ?? []).filter((alerta) => alerta.status === 'ATIVO').length
}
