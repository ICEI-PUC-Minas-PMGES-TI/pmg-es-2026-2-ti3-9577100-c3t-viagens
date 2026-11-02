import { dataValida, validarValor } from './viagem.js'

export const STATUS_PAGAMENTO = [
  { value: 'PENDENTE', label: 'Pendente' },
  { value: 'PAGO', label: 'Pago' },
  { value: 'CANCELADO', label: 'Cancelado' },
]

export const FORMAS_PAGAMENTO = [
  { value: 'PIX', label: 'Pix' },
  { value: 'CARTAO', label: 'Cartão' },
  { value: 'BOLETO', label: 'Boleto' },
]

export const SITUACOES_FILTRO = [
  ...STATUS_PAGAMENTO,
  { value: 'VENCIDO', label: 'Vencido' },
  { value: 'SEM_LANCAMENTO', label: 'Sem lançamento' },
]

export const ROTULO_STATUS = Object.fromEntries(STATUS_PAGAMENTO.map((item) => [item.value, item.label]))
export const ROTULO_FORMA = Object.fromEntries(FORMAS_PAGAMENTO.map((item) => [item.value, item.label]))
export const ROTULO_SITUACAO = Object.fromEntries(SITUACOES_FILTRO.map((item) => [item.value, item.label]))

export const LINHAS_PRIMEIRA_PAGINA = 14
export const LINHAS_DEMAIS_PAGINAS = 22

const TOM_BADGE = {
  PENDENTE: 'pendente',
  PAGO: 'confirmada',
  CANCELADO: 'cancelada',
  VENCIDO: 'atrasada',
  SEM_LANCAMENTO: 'neutral',
}

export function tomDaSituacao(situacao) {
  return TOM_BADGE[situacao] ?? 'neutral'
}

export function paraCentavos(valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return 0
  return Math.round(numero * 100)
}

export function somarCentavos(valores) {
  return valores.reduce((total, valor) => total + paraCentavos(valor), 0)
}

export function centavosParaReais(centavos) {
  return centavos / 100
}

export function achatar(clientes) {
  const linhas = []
  for (const cliente of clientes ?? []) {
    for (const item of cliente.viagens ?? []) {
      const viagem = item.viagem
      const pagamento = item.pagamento ?? null
      if (!viagem) continue
      if (!pagamento && viagem.status === 'CANCELADA') continue
      linhas.push({
        id: viagem.id,
        clienteId: cliente.clienteId,
        cliente: cliente.nome ?? '',
        destino: viagem.destino ?? '',
        dataIda: viagem.dataIda ?? null,
        viagemCancelada: viagem.status === 'CANCELADA',
        valorViagem: viagem.valor ?? 0,
        pagamento,
      })
    }
  }
  return linhas
}

export function situacaoDe(linha) {
  if (!linha.pagamento) return 'SEM_LANCAMENTO'
  if (linha.pagamento.vencido) return 'VENCIDO'
  return linha.pagamento.status
}

export function resumir(linhas) {
  const resumo = {
    PENDENTE: { quantidade: 0, centavos: 0 },
    PAGO: { quantidade: 0, centavos: 0 },
    CANCELADO: { quantidade: 0, centavos: 0 },
    VENCIDO: { quantidade: 0, centavos: 0 },
    SEM_LANCAMENTO: { quantidade: 0, centavos: 0 },
  }
  for (const linha of linhas) {
    if (!linha.pagamento) {
      resumo.SEM_LANCAMENTO.quantidade += 1
      resumo.SEM_LANCAMENTO.centavos += paraCentavos(linha.valorViagem)
      continue
    }
    const alvo = resumo[linha.pagamento.status]
    if (!alvo) continue
    const centavos = paraCentavos(linha.pagamento.valorFinal)
    alvo.quantidade += 1
    alvo.centavos += centavos
    if (linha.pagamento.vencido) {
      resumo.VENCIDO.quantidade += 1
      resumo.VENCIDO.centavos += centavos
    }
  }
  return resumo
}

export function normalizarBusca(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function filtrar(linhas, { busca = '', situacao = '' } = {}) {
  const termo = normalizarBusca(busca)
  return linhas.filter((linha) => {
    if (termo) {
      const alvo = `${normalizarBusca(linha.cliente)} ${normalizarBusca(linha.destino)}`
      if (!alvo.includes(termo)) return false
    }
    if (!situacao) return true
    if (situacao === 'VENCIDO') return Boolean(linha.pagamento?.vencido)
    if (situacao === 'SEM_LANCAMENTO') return !linha.pagamento
    return linha.pagamento?.status === situacao
  })
}

export function descreverFiltros({ busca = '', situacao = '' } = {}) {
  const partes = []
  if (situacao) partes.push(`Situação: ${ROTULO_SITUACAO[situacao] ?? situacao}`)
  if (String(busca).trim()) partes.push(`Busca: ${String(busca).trim()}`)
  return partes.length > 0 ? partes.join(' · ') : 'Todos os lançamentos'
}

export function formPagamentoInicial(linha) {
  if (linha.pagamento) {
    return {
      valorFinal: Number(linha.pagamento.valorFinal).toFixed(2),
      formaPagamento: linha.pagamento.formaPagamento ?? '',
      dataVencimento: linha.pagamento.dataVencimento ?? '',
      status: linha.pagamento.status ?? 'PENDENTE',
    }
  }
  return {
    valorFinal: Number(linha.valorViagem ?? 0) > 0 ? Number(linha.valorViagem).toFixed(2) : '',
    formaPagamento: '',
    dataVencimento: '',
    status: linha.viagemCancelada ? 'CANCELADO' : 'PENDENTE',
  }
}

export function normalizarValorDigitado(texto) {
  const limpo = String(texto ?? '').trim().replace(/^R\$\s*/i, '').replace(/\s/g, '')
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(limpo)) return limpo.replace(/\./g, '').replace(',', '.')
  if (/^\d+,\d+$/.test(limpo)) return limpo.replace(',', '.')
  return limpo
}

export function validarPagamento(form, viagemCancelada = false) {
  const erros = {}

  const erroValor = validarValor(normalizarValorDigitado(form.valorFinal))
  if (erroValor) erros.valorFinal = erroValor.replace('valor da viagem', 'valor final')

  if (!FORMAS_PAGAMENTO.some((forma) => forma.value === form.formaPagamento)) {
    erros.formaPagamento = 'Selecione a forma de pagamento.'
  }

  if (!form.dataVencimento) {
    erros.dataVencimento = 'Informe a data de vencimento.'
  } else if (!dataValida(form.dataVencimento)) {
    erros.dataVencimento = 'Informe uma data de vencimento válida.'
  }

  if (!STATUS_PAGAMENTO.some((status) => status.value === form.status)) {
    erros.status = 'Selecione o status do pagamento.'
  } else if (viagemCancelada && form.status !== 'CANCELADO') {
    erros.status = 'Uma viagem cancelada só aceita o status Cancelado.'
  }

  return erros
}

export function montarPagamento(form) {
  return {
    valorFinal: Number(normalizarValorDigitado(form.valorFinal)),
    formaPagamento: form.formaPagamento,
    dataVencimento: form.dataVencimento,
    status: form.status,
  }
}

export function distribuirEmPaginas(linhas, primeira = LINHAS_PRIMEIRA_PAGINA, demais = LINHAS_DEMAIS_PAGINAS) {
  const paginas = [linhas.slice(0, primeira)]
  for (let inicio = primeira; inicio < linhas.length; inicio += demais) {
    paginas.push(linhas.slice(inicio, inicio + demais))
  }
  return paginas
}

export function nomeArquivoRelatorio(dataIso) {
  const seguro = String(dataIso ?? '').replace(/[^0-9-]/g, '')
  return `relatorio-financeiro-${seguro || 'sem-data'}.pdf`
}
