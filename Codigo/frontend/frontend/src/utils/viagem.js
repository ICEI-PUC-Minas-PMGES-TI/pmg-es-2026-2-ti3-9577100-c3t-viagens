/**
 * Constantes e validação do formulário de viagem, compartilhadas entre o
 * cadastro (/admin/reservas/nova) e a edição na lista (/admin/reservas/viagens).
 */

export const MODALIDADES = [
  { value: 'AEREO', label: 'Aéreo' },
  { value: 'RODOVIARIO', label: 'Rodoviário' },
  { value: 'MARITIMO', label: 'Marítimo' },
  { value: 'OUTRO', label: 'Outro' },
]

/** value -> label ("AEREO" -> "Aéreo"). */
export const MODAL_LABEL = Object.fromEntries(MODALIDADES.map((modal) => [modal.value, modal.label]))

export const FORM_INICIAL = {
  destino: '',
  dataIda: '',
  dataVolta: '',
  modalTransporte: '',
  companhia: '',
  fornecedorId: '',
  fornecedorNome: '',
  valor: '',
}

// Usa o mesmo dia comercial do backend, mesmo em computadores com outro fuso.
export function hoje(agora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(agora)
  const campo = (tipo) => partes.find((parte) => parte.type === tipo).value
  return `${campo('year')}-${campo('month')}-${campo('day')}`
}

export const VALOR_MAXIMO = '9999999999.99'

export function fornecedorIdDoForm(form) {
  const id = Number(form?.fornecedorId)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function dataValida(entrada) {
  if (typeof entrada !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entrada)) return false
  const [ano, mes, dia] = entrada.split('-').map(Number)
  if (ano < 1 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return false
  const data = new Date(0)
  data.setUTCFullYear(ano, mes - 1, dia)
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia
}

// Valida a representacao decimal antes de Number(), para nao esconder fracoes por arredondamento.
export function validarValor(entrada) {
  const texto = String(entrada ?? '').trim()
  if (!texto) return 'Informe o valor da viagem.'
  if (!/^\d+(?:\.\d+)?$/.test(texto)) return 'Informe um valor válido em reais.'
  const [inteiro, fracao = ''] = texto.split('.')
  if (fracao.replace(/0+$/, '').length > 2) {
    return 'O valor deve ter no máximo duas casas decimais, sem fração de centavo.'
  }
  const centavos = BigInt(inteiro) * 100n + BigInt(fracao.padEnd(2, '0').slice(0, 2))
  if (centavos <= 0n) return 'O valor da viagem deve ser maior que zero.'
  if (centavos > 999999999999n) return 'O valor não pode ultrapassar R$ 9.999.999.999,99.'
  return null
}

/**
 * Validação do formulário. Na edição (`idaOriginal` informada), a regra "ida não pode ser
 * anterior a hoje" só vale se a data de ida foi alterada (mesma regra do backend), e o
 * cliente não é exigido porque não pode ser trocado.
 */
export function validar(form, clienteSelecionado, idaOriginal = null) {
  const erros = {}
  const edicao = idaOriginal !== null

  if (!edicao && !clienteSelecionado) {
    erros.clienteId = 'Selecione o cliente da viagem.'
  } else if (!edicao && (!Number.isSafeInteger(Number(clienteSelecionado.id)) || Number(clienteSelecionado.id) <= 0)) {
    erros.clienteId = 'Selecione um cliente válido.'
  }

  if (!String(form.destino ?? '').trim()) {
    erros.destino = 'Informe o destino da viagem.'
  } else if (String(form.destino ?? '').trim().length > 120) {
    erros.destino = 'O destino deve ter no máximo 120 caracteres.'
  }

  if (!form.dataIda) {
    erros.dataIda = 'Informe a data de ida.'
  } else if (!dataValida(form.dataIda)) {
    erros.dataIda = 'Informe uma data de ida válida.'
  } else if (form.dataIda < hoje() && !(edicao && form.dataIda === idaOriginal)) {
    erros.dataIda = 'A data de ida não pode ser anterior a hoje.'
  }

  if (form.dataVolta && !dataValida(form.dataVolta)) {
    erros.dataVolta = 'Informe uma data de volta válida.'
  } else if (form.dataVolta && dataValida(form.dataIda) && form.dataVolta <= form.dataIda) {
    erros.dataVolta = 'A data de volta deve ser posterior à data de ida.'
  }

  if (!MODALIDADES.some((modal) => modal.value === form.modalTransporte)) {
    erros.modalTransporte = 'Selecione o modal de transporte.'
  }

  if (!String(form.companhia ?? '').trim()) {
    erros.companhia = 'Informe a companhia.'
  } else if (String(form.companhia ?? '').trim().length > 120) {
    erros.companhia = 'A companhia deve ter no máximo 120 caracteres.'
  }

  if (!fornecedorIdDoForm(form)) {
    if (!String(form.fornecedorNome ?? '').trim()) {
      erros.fornecedorNome = 'Informe o fornecedor/consolidadora.'
    } else if (String(form.fornecedorNome ?? '').trim().length > 150) {
      erros.fornecedorNome = 'O fornecedor deve ter no máximo 150 caracteres.'
    }
  }

  const erroValor = validarValor(form.valor)
  if (erroValor) erros.valor = erroValor

  return erros
}