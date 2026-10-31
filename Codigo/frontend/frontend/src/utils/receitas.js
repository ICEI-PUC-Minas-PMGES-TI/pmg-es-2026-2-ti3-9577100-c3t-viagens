import { paraCentavos } from './financeiro.js'

export const ANO_MINIMO = 2000
export const ANO_MAXIMO = 2100

export function anosDisponiveis(anoAtual, quantidade = 6) {
  const anos = []
  for (let ano = anoAtual; ano > anoAtual - quantidade; ano -= 1) {
    if (ano >= ANO_MINIMO && ano <= ANO_MAXIMO) anos.push(ano)
  }
  return anos
}

export function variacaoPercentual(atual, anterior) {
  const base = paraCentavos(anterior)
  if (base <= 0) return null
  return ((paraCentavos(atual) - base) / base) * 100
}

export function paraSerie(meses) {
  return (meses ?? []).map((mes) => ({ label: mes.rotulo, value: Number(mes.valor ?? 0) }))
}

export function melhorMes(meses) {
  let melhor = null
  for (const mes of meses ?? []) {
    const centavos = paraCentavos(mes.valor)
    if (centavos > 0 && (melhor === null || centavos > melhor.centavos)) {
      melhor = { rotulo: mes.rotulo, mes: mes.mes, centavos }
    }
  }
  return melhor
}

export function participacaoNoAno(valor, totalAno) {
  const total = paraCentavos(totalAno)
  if (total <= 0) return 0
  return (paraCentavos(valor) / total) * 100
}

export function semReceita(resumo) {
  return !resumo || paraCentavos(resumo.totalAno) === 0
}
