export const MAX_PASSAGEIROS = 30

export function validarPassageiros(entrada) {
  const quantidade = Number(entrada)
  if (!Number.isInteger(quantidade)) {
    return 'Informe uma quantidade inteira de passageiros.'
  }
  if (quantidade < 1) return 'A viagem deve ter pelo menos 1 passageiro.'
  if (quantidade > MAX_PASSAGEIROS) {
    return `Para grupos acima de ${MAX_PASSAGEIROS} passageiros, fale com um especialista.`
  }
  return null
}

export function solicitacaoAberta(status) {
  return status === 'PENDENTE' || status === 'EM_ANALISE'
}
