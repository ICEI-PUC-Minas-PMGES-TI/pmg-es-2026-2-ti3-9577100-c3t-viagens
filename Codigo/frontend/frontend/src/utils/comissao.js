export const JUSTIFICATIVA_MIN = 5
export const JUSTIFICATIVA_MAX = 300
export const PERCENTUAL_MINIMO = 0
export const PERCENTUAL_MAXIMO = 100

export const ROTULO_TIPO_HISTORICO = {
  CALCULO: 'Cálculo',
  RECALCULO: 'Recálculo',
  AJUSTE: 'Ajuste promocional',
}

export const TOM_TIPO_HISTORICO = {
  CALCULO: 'confirmada',
  RECALCULO: 'neutral',
  AJUSTE: 'em_analise',
}

export function rotaDaComissao(viagemId) {
  return `/admin/reservas/viagens/${viagemId}/comissao`
}

export function formAjusteVazio() {
  return { percentual: '', justificativa: '' }
}

export function lerPercentualDoAjuste(entrada) {
  const texto = String(entrada ?? '').trim().replace(',', '.')
  if (!texto) return { erro: 'Informe o percentual do ajuste.' }
  if (!/^\d+(?:\.\d+)?$/.test(texto)) return { erro: 'Informe um percentual válido. Ex.: 15 ou 12,5' }

  const [, fracao = ''] = texto.split('.')
  if (fracao.replace(/0+$/, '').length > 2) return { erro: 'O percentual deve ter no máximo duas casas decimais.' }

  const valor = Number(texto)
  if (valor < PERCENTUAL_MINIMO || valor > PERCENTUAL_MAXIMO) {
    return { erro: `O percentual deve estar entre ${PERCENTUAL_MINIMO} e ${PERCENTUAL_MAXIMO}.` }
  }
  return { valor }
}

export function validarAjuste(form) {
  const erros = {}

  const percentual = lerPercentualDoAjuste(form.percentual)
  if (percentual.erro) erros.percentual = percentual.erro

  const justificativa = String(form.justificativa ?? '').trim()
  if (!justificativa) erros.justificativa = 'Informe a justificativa do ajuste.'
  else if (justificativa.length < JUSTIFICATIVA_MIN) {
    erros.justificativa = `A justificativa deve ter ao menos ${JUSTIFICATIVA_MIN} caracteres.`
  } else if (justificativa.length > JUSTIFICATIVA_MAX) {
    erros.justificativa = `A justificativa deve ter no máximo ${JUSTIFICATIVA_MAX} caracteres.`
  }

  return erros
}

export function montarAjuste(form, responsavel) {
  return {
    percentual: lerPercentualDoAjuste(form.percentual).valor,
    justificativa: String(form.justificativa ?? '').trim(),
    responsavel: String(responsavel ?? '').trim(),
  }
}

function vazio(valor) {
  return valor === null || valor === undefined || String(valor).trim() === ''
}

export function valorEstimado(base, percentual) {
  if (vazio(base) || vazio(percentual)) return null
  const baseNumero = Number(base)
  const percentualNumero = Number(percentual)
  if (!Number.isFinite(baseNumero) || !Number.isFinite(percentualNumero)) return null
  if (baseNumero < 0 || percentualNumero < PERCENTUAL_MINIMO || percentualNumero > PERCENTUAL_MAXIMO) return null

  const centavosDaBase = BigInt(Math.round(baseNumero * 100))
  const pontosBase = BigInt(Math.round(percentualNumero * 100))
  const centavos = (centavosDaBase * pontosBase + 5000n) / 10000n
  return Number(centavos) / 100
}

export function viagemIdValido(valor) {
  const texto = String(valor ?? '')
  return /^\d+$/.test(texto) && Number.isSafeInteger(Number(texto)) && Number(texto) > 0
}

export function baseDaEstimativa(comissao) {
  if (!comissao) return null
  if (comissao.desatualizada && !vazio(comissao.valorViagem)) return Number(comissao.valorViagem)
  return vazio(comissao.baseCalculo) ? null : Number(comissao.baseCalculo)
}

export function estimarAjuste(comissao, percentual) {
  const lido = lerPercentualDoAjuste(percentual)
  if (lido.erro) return null
  const base = baseDaEstimativa(comissao)
  if (base === null) return null
  return valorEstimado(base, lido.valor)
}

export function formatarPercentual(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return '—'
  const texto = Number.isInteger(numero) ? String(numero) : numero.toFixed(2).replace(/0+$/, '')
  return `${texto.replace('.', ',')}%`
}

export function temAjusteAtivo(comissao) {
  return comissao?.percentualAjuste !== null && comissao?.percentualAjuste !== undefined
}

export function estaCalculada(comissao) {
  return comissao?.status === 'CALCULADA'
}

export function podeAjustar(comissao) {
  return estaCalculada(comissao) && !comissao.viagemCancelada
}

export function pendenciaBloqueante(comissao) {
  return comissao?.status === 'PENDENTE' && Boolean(comissao.campo)
}

export function podeRecalcular(comissao) {
  if (!comissao || comissao.viagemCancelada) return false
  return !pendenciaBloqueante(comissao)
}

export function precisaDefinirRegra(comissao) {
  return pendenciaBloqueante(comissao) && ['fornecedorId', 'percentualComissao'].includes(comissao.campo)
}

export function situacaoDaComissao(comissao) {
  if (!comissao) return null
  if (comissao.viagemCancelada) return { rotulo: 'Viagem cancelada', tom: 'cancelada' }
  if (comissao.status === 'PENDENTE') return { rotulo: 'Pendente', tom: 'pendente' }
  if (comissao.desatualizada) return { rotulo: 'Desatualizada', tom: 'a_vencer' }
  if (temAjusteAtivo(comissao)) return { rotulo: 'Com ajuste', tom: 'em_analise' }
  return { rotulo: 'Calculada', tom: 'confirmada' }
}
