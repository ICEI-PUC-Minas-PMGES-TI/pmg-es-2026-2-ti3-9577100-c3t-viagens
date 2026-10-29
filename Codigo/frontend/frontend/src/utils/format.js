const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

const currencyFormatterCents = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 2,
})

const numberFormatter = new Intl.NumberFormat('pt-BR')

/** Formata em Real sem casas decimais, ex.: "R$ 284.750". */
export function formatCurrency(value) {
  return currencyFormatter.format(value ?? 0)
}

/** Formata em Real com centavos, ex.: "R$ 6.058,40". */
export function formatCurrencyCents(value) {
  return currencyFormatterCents.format(value ?? 0)
}

/** Formata em Real de forma compacta, ex.: "R$ 284,8 mil" / "R$ 1,2 mi". Usado em eixos de gráfico. */
export function formatCompactCurrency(value) {
  const abs = Math.abs(value ?? 0)
  const sinal = value < 0 ? '-' : ''

  if (abs >= 1_000_000) {
    return `${sinal}R$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')} mi`
  }
  if (abs >= 1_000) {
    return `${sinal}R$ ${(abs / 1_000).toFixed(0)} mil`
  }
  return currencyFormatter.format(value ?? 0)
}

/** Formata um inteiro com separador de milhar, ex.: "1.284". */
export function formatNumber(value) {
  return numberFormatter.format(value ?? 0)
}

/** Formata percentual, ex.: "34,5%". */
export function formatPercent(value, decimals = 1) {
  return `${(value ?? 0).toFixed(decimals).replace('.', ',')}%`
}

/** Percentual com sinal explícito, ex.: "+12,4%" / "-3,2%". Usado nas variações dos KPIs. */
export function formatSignedPercent(value, decimals = 1) {
  if (value === null || value === undefined) return '—'
  const sinal = value > 0 ? '+' : ''
  return `${sinal}${value.toFixed(decimals).replace('.', ',')}%`
}

/** Formata uma data ISO ("YYYY-MM-DD") como "dd/mm". */
export function formatDateShort(isoDate) {
  if (!isoDate) return '—'
  const [, mes, dia] = isoDate.split('-')
  return `${dia}/${mes}`
}

/** Formata uma data ISO ("YYYY-MM-DD") como "dd/mm/aaaa". */
export function formatDate(isoDate) {
  if (!isoDate) return '—'
  const [ano, mes, dia] = isoDate.split('-')
  return `${dia}/${mes}/${ano}`
}

/** Formata um LocalDateTime ISO ("YYYY-MM-DDTHH:mm:ss") como "dd/mm/aaaa às HH:mm". */
export function formatDateTime(isoDateTime) {
  if (!isoDateTime) return '—'
  const data = new Date(isoDateTime)
  if (Number.isNaN(data.getTime())) return '—'
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const ano = data.getFullYear()
  const hora = String(data.getHours()).padStart(2, '0')
  const minuto = String(data.getMinutes()).padStart(2, '0')
  return `${dia}/${mes}/${ano} às ${hora}:${minuto}`
}

/** Mantém só os dígitos de um texto (ex.: CPF digitado com máscara). */
export function apenasDigitos(texto) {
  return String(texto ?? '').replace(/\D/g, '')
}

/** Formata 11 dígitos como CPF ("000.000.000-00"); devolve o texto original se não tiver 11 dígitos. */
export function formatCpf(valor) {
  const digitos = apenasDigitos(valor)
  if (digitos.length !== 11) return valor || ''
  return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

/** Valida o CPF (11 dígitos, sem sequência repetida, dígitos verificadores corretos). */
export function cpfValido(valor) {
  const cpf = apenasDigitos(valor)
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false

  const digito = (quantidade) => {
    let soma = 0
    for (let i = 0; i < quantidade; i++) soma += Number(cpf[i]) * (quantidade + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10])
}

export function mascaraCpf(valor) {
  return apenasDigitos(valor)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

export function mascaraTelefone(valor) {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length === 0) return ''
  if (digitos.length <= 2) return `(${digitos}`
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}
