import { dataValida, hoje } from './viagem.js'

export const MAX_LOCAL = 120
export const MAX_FILTROS = 300

export function formCotacaoVazio() {
  return { origem: '', destino: '', dataIda: '', dataVolta: '', filtros: '' }
}

export function validarConsulta(form, dataDeHoje = hoje()) {
  const erros = {}
  const origem = String(form.origem ?? '').trim()
  const destino = String(form.destino ?? '').trim()
  const filtros = String(form.filtros ?? '').trim()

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

  if (!form.dataIda) {
    erros.dataIda = 'Informe a data de ida.'
  } else if (!dataValida(form.dataIda)) {
    erros.dataIda = 'Informe uma data de ida válida.'
  } else if (form.dataIda < dataDeHoje) {
    erros.dataIda = 'A data de ida não pode ser anterior a hoje.'
  }

  if (form.dataVolta) {
    if (!dataValida(form.dataVolta)) {
      erros.dataVolta = 'Informe uma data de volta válida.'
    } else if (dataValida(form.dataIda) && form.dataVolta <= form.dataIda) {
      erros.dataVolta = 'A data de volta deve ser posterior à data de ida.'
    }
  }

  if (filtros.length > MAX_FILTROS) {
    erros.filtros = `Os filtros devem ter no máximo ${MAX_FILTROS} caracteres.`
  }

  return erros
}

export function montarConsulta(form) {
  const dataVolta = String(form.dataVolta ?? '').trim()
  const filtros = String(form.filtros ?? '').trim()
  return {
    origem: String(form.origem ?? '').trim(),
    destino: String(form.destino ?? '').trim(),
    dataIda: form.dataIda,
    dataVolta: dataVolta || null,
    filtros: filtros || null,
  }
}

export function tituloDoResultado(status) {
  if (status === 'OK') return 'Tarifas encontradas'
  if (status === 'SEM_RESULTADOS') return 'Nenhuma tarifa encontrada'
  return 'Consulta indisponível'
}

export function resultadoExigeFluxoManual(status) {
  return status === 'INDISPONIVEL' || status === 'SEM_RESULTADOS'
}
