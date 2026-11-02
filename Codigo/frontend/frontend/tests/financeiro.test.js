import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LINHAS_DEMAIS_PAGINAS,
  LINHAS_PRIMEIRA_PAGINA,
  achatar,
  descreverFiltros,
  distribuirEmPaginas,
  filtrar,
  formPagamentoInicial,
  montarPagamento,
  nomeArquivoRelatorio,
  normalizarBusca,
  normalizarValorDigitado,
  paraCentavos,
  resumir,
  situacaoDe,
  somarCentavos,
  validarPagamento,
} from '../src/utils/financeiro.js'

function pagamento(sobrescrever = {}) {
  return {
    id: 1,
    viagemId: 10,
    clienteId: 1,
    valorFinal: 1000,
    formaPagamento: 'PIX',
    dataVencimento: '2026-12-31',
    status: 'PENDENTE',
    vencido: false,
    ...sobrescrever,
  }
}

function linha(id, cliente, destino, pag, extra = {}) {
  return { id, clienteId: id, cliente, destino, dataIda: '2026-12-01', viagemCancelada: false, valorViagem: 1000, pagamento: pag, ...extra }
}

test('centavos: converte reais sem erro de ponto flutuante', () => {
  assert.equal(paraCentavos(0.1), 10)
  assert.equal(paraCentavos(2300.5), 230050)
  assert.equal(paraCentavos('1000.00'), 100000)
  assert.equal(paraCentavos(9999999999.99), 999999999999)
  assert.equal(paraCentavos(null), 0)
  assert.equal(paraCentavos(undefined), 0)
  assert.equal(paraCentavos('abc'), 0)
})

test('centavos: somar em inteiros evita 0.1 + 0.2', () => {
  assert.equal(somarCentavos([0.1, 0.2]), 30)
  assert.equal(somarCentavos([2300.5, 1000]), 330050)
  assert.equal(somarCentavos([]), 0)
  assert.equal(somarCentavos([9999999999.99, 0.01]), 1000000000000)
})

test('achatar: uma linha por viagem, com o pagamento quando existir', () => {
  const clientes = [
    {
      clienteId: 1,
      nome: 'Maria',
      viagens: [
        { viagem: { id: 10, destino: 'Lisboa', valor: 5000, status: 'CONFIRMADA' }, pagamento: pagamento() },
        { viagem: { id: 11, destino: 'Roma', valor: 3000, status: 'CONFIRMADA' }, pagamento: null },
      ],
    },
    { clienteId: 2, nome: 'Sem viagens', viagens: [] },
  ]

  const linhas = achatar(clientes)

  assert.deepEqual(linhas.map((l) => [l.id, l.cliente, l.destino]), [[10, 'Maria', 'Lisboa'], [11, 'Maria', 'Roma']])
  assert.equal(linhas[1].pagamento, null)
})

test('achatar: viagem cancelada sem lançamento não entra, com lançamento entra', () => {
  const clientes = [
    {
      clienteId: 1,
      nome: 'Maria',
      viagens: [
        { viagem: { id: 10, destino: 'A', valor: 100, status: 'CANCELADA' }, pagamento: null },
        { viagem: { id: 11, destino: 'B', valor: 100, status: 'CANCELADA' }, pagamento: pagamento({ status: 'CANCELADO' }) },
      ],
    },
  ]

  const linhas = achatar(clientes)

  assert.deepEqual(linhas.map((l) => l.id), [11])
  assert.equal(linhas[0].viagemCancelada, true)
})

test('achatar: entradas ausentes não quebram', () => {
  assert.deepEqual(achatar(undefined), [])
  assert.deepEqual(achatar([{ clienteId: 1, nome: 'X' }]), [])
  assert.deepEqual(achatar([{ clienteId: 1, nome: 'X', viagens: [{ viagem: null, pagamento: null }] }]), [])
})

test('situação: sem lançamento, vencido ou o status gravado', () => {
  assert.equal(situacaoDe(linha(1, 'A', 'X', null)), 'SEM_LANCAMENTO')
  assert.equal(situacaoDe(linha(1, 'A', 'X', pagamento({ vencido: true }))), 'VENCIDO')
  assert.equal(situacaoDe(linha(1, 'A', 'X', pagamento({ status: 'PAGO' }))), 'PAGO')
  assert.equal(situacaoDe(linha(1, 'A', 'X', pagamento({ status: 'CANCELADO' }))), 'CANCELADO')
})

test('resumo: soma por status em centavos e conta vencidos dentro dos pendentes', () => {
  const linhas = [
    linha(1, 'A', 'X', pagamento({ valorFinal: 2300.5, status: 'PENDENTE', vencido: true })),
    linha(2, 'B', 'Y', pagamento({ valorFinal: 1000, status: 'PENDENTE' })),
    linha(3, 'C', 'Z', pagamento({ valorFinal: 500.25, status: 'PAGO' })),
    linha(4, 'D', 'W', pagamento({ valorFinal: 700, status: 'CANCELADO' })),
    linha(5, 'E', 'V', null, { valorViagem: 1500.1 }),
  ]

  const resumo = resumir(linhas)

  assert.deepEqual(resumo.PENDENTE, { quantidade: 2, centavos: 330050 })
  assert.deepEqual(resumo.VENCIDO, { quantidade: 1, centavos: 230050 })
  assert.deepEqual(resumo.PAGO, { quantidade: 1, centavos: 50025 })
  assert.deepEqual(resumo.CANCELADO, { quantidade: 1, centavos: 70000 })
  assert.deepEqual(resumo.SEM_LANCAMENTO, { quantidade: 1, centavos: 150010 })
})

test('resumo: pago ou cancelado nunca contam como vencido, e lista vazia zera tudo', () => {
  const resumo = resumir([linha(1, 'A', 'X', pagamento({ status: 'PAGO', vencido: false }))])
  assert.equal(resumo.VENCIDO.quantidade, 0)
  const vazio = resumir([])
  for (const chave of Object.keys(vazio)) assert.deepEqual(vazio[chave], { quantidade: 0, centavos: 0 })
})

test('filtro: busca ignora acento e maiúsculas em cliente e destino', () => {
  const linhas = [linha(1, 'José Álvares', 'São Paulo', null), linha(2, 'Maria', 'Lisboa', null)]

  assert.deepEqual(filtrar(linhas, { busca: 'jose' }).map((l) => l.id), [1])
  assert.deepEqual(filtrar(linhas, { busca: 'SAO PAULO' }).map((l) => l.id), [1])
  assert.deepEqual(filtrar(linhas, { busca: 'lisb' }).map((l) => l.id), [2])
  assert.deepEqual(filtrar(linhas, { busca: 'inexistente' }), [])
  assert.equal(filtrar(linhas, { busca: '   ' }).length, 2)
  assert.equal(filtrar(linhas).length, 2)
})

test('filtro: por situação, incluindo vencido e sem lançamento', () => {
  const linhas = [
    linha(1, 'A', 'X', pagamento({ status: 'PENDENTE', vencido: true })),
    linha(2, 'B', 'Y', pagamento({ status: 'PENDENTE' })),
    linha(3, 'C', 'Z', pagamento({ status: 'PAGO' })),
    linha(4, 'D', 'W', null),
  ]

  assert.deepEqual(filtrar(linhas, { situacao: 'PENDENTE' }).map((l) => l.id), [1, 2])
  assert.deepEqual(filtrar(linhas, { situacao: 'VENCIDO' }).map((l) => l.id), [1])
  assert.deepEqual(filtrar(linhas, { situacao: 'PAGO' }).map((l) => l.id), [3])
  assert.deepEqual(filtrar(linhas, { situacao: 'SEM_LANCAMENTO' }).map((l) => l.id), [4])
  assert.deepEqual(filtrar(linhas, { situacao: 'PENDENTE', busca: 'b' }).map((l) => l.id), [2])
  assert.deepEqual(filtrar(linhas, { situacao: 'CANCELADO' }), [])
})

test('normalização de busca e descrição dos filtros', () => {
  assert.equal(normalizarBusca('  Ação  '), 'acao')
  assert.equal(normalizarBusca(null), '')
  assert.equal(descreverFiltros({}), 'Todos os lançamentos')
  assert.equal(descreverFiltros({ situacao: 'VENCIDO' }), 'Situação: Vencido')
  assert.equal(descreverFiltros({ situacao: 'PAGO', busca: ' maria ' }), 'Situação: Pago · Busca: maria')
})

test('valor digitado: aceita vírgula, milhar e R$', () => {
  assert.equal(normalizarValorDigitado('2300,50'), '2300.50')
  assert.equal(normalizarValorDigitado('R$ 2.300,50'), '2300.50')
  assert.equal(normalizarValorDigitado('1.234.567,89'), '1234567.89')
  assert.equal(normalizarValorDigitado('2300.50'), '2300.50')
  assert.equal(normalizarValorDigitado(' 100 '), '100')
  assert.equal(normalizarValorDigitado(undefined), '')
})

const formValido = (sobrescrever = {}) => ({
  valorFinal: '2300.50',
  formaPagamento: 'PIX',
  dataVencimento: '2026-12-31',
  status: 'PENDENTE',
  ...sobrescrever,
})

test('validação: formulário válido não tem erros', () => {
  assert.deepEqual(validarPagamento(formValido()), {})
  assert.deepEqual(validarPagamento(formValido({ valorFinal: '2.300,50' })), {})
  assert.deepEqual(validarPagamento(formValido({ dataVencimento: '2020-01-01' })), {})
})

test('validação: valor final vazio, zero, negativo, com 3 casas ou acima do máximo', () => {
  for (const valorFinal of ['', '0', '0.00', '-5', '10.001', 'abc', '10000000000.00']) {
    assert.ok(validarPagamento(formValido({ valorFinal })).valorFinal, valorFinal)
  }
  assert.equal(validarPagamento(formValido({ valorFinal: '10.100' })).valorFinal, undefined)
  assert.equal(validarPagamento(formValido({ valorFinal: '9999999999.99' })).valorFinal, undefined)
  assert.match(validarPagamento(formValido({ valorFinal: '' })).valorFinal, /valor final/)
})

test('validação: forma, vencimento e status obrigatórios', () => {
  const erros = validarPagamento({ valorFinal: '10', formaPagamento: '', dataVencimento: '', status: '' })
  assert.ok(erros.formaPagamento && erros.dataVencimento && erros.status)
  assert.ok(validarPagamento(formValido({ formaPagamento: 'DINHEIRO' })).formaPagamento)
  assert.ok(validarPagamento(formValido({ status: 'ATRASADO' })).status)
})

test('validação: data de vencimento impossível é recusada', () => {
  for (const dataVencimento of ['2026-02-30', '2026-13-01', '31/12/2026', '2026-1-1', '0000-01-01']) {
    assert.ok(validarPagamento(formValido({ dataVencimento })).dataVencimento, dataVencimento)
  }
})

test('validação: viagem cancelada só aceita o status cancelado', () => {
  assert.ok(validarPagamento(formValido({ status: 'PAGO' }), true).status)
  assert.ok(validarPagamento(formValido({ status: 'PENDENTE' }), true).status)
  assert.equal(validarPagamento(formValido({ status: 'CANCELADO' }), true).status, undefined)
  assert.equal(validarPagamento(formValido({ status: 'PAGO' }), false).status, undefined)
})

test('montar pagamento: valor numérico em reais e demais campos intactos', () => {
  assert.deepEqual(montarPagamento(formValido({ valorFinal: 'R$ 2.300,50' })), {
    valorFinal: 2300.5,
    formaPagamento: 'PIX',
    dataVencimento: '2026-12-31',
    status: 'PENDENTE',
  })
})

test('formulário inicial: novo lançamento herda o valor da viagem e edição usa o gravado', () => {
  assert.deepEqual(formPagamentoInicial(linha(1, 'A', 'X', null, { valorViagem: 1500 })), {
    valorFinal: '1500.00',
    formaPagamento: '',
    dataVencimento: '',
    status: 'PENDENTE',
  })
  assert.equal(formPagamentoInicial(linha(1, 'A', 'X', null, { viagemCancelada: true })).status, 'CANCELADO')
  assert.equal(formPagamentoInicial(linha(1, 'A', 'X', null, { valorViagem: 0 })).valorFinal, '')
  assert.deepEqual(
    formPagamentoInicial(linha(1, 'A', 'X', pagamento({ valorFinal: 99.9, formaPagamento: 'BOLETO', status: 'PAGO' }))),
    { valorFinal: '99.90', formaPagamento: 'BOLETO', dataVencimento: '2026-12-31', status: 'PAGO' },
  )
})

test('paginação do PDF: vazio, página cheia e uma linha a mais', () => {
  const nlinhas = (n) => Array.from({ length: n }, (_, i) => i)

  assert.deepEqual(distribuirEmPaginas([]).map((p) => p.length), [0])
  assert.deepEqual(distribuirEmPaginas(nlinhas(LINHAS_PRIMEIRA_PAGINA)).map((p) => p.length), [LINHAS_PRIMEIRA_PAGINA])
  assert.deepEqual(distribuirEmPaginas(nlinhas(LINHAS_PRIMEIRA_PAGINA + 1)).map((p) => p.length), [LINHAS_PRIMEIRA_PAGINA, 1])
  const total = LINHAS_PRIMEIRA_PAGINA + LINHAS_DEMAIS_PAGINAS * 2 + 3
  const paginas = distribuirEmPaginas(nlinhas(total))
  assert.deepEqual(paginas.map((p) => p.length), [LINHAS_PRIMEIRA_PAGINA, LINHAS_DEMAIS_PAGINAS, LINHAS_DEMAIS_PAGINAS, 3])
  assert.equal(paginas.flat().length, total)
})

test('nome do arquivo do relatório é seguro', () => {
  assert.equal(nomeArquivoRelatorio('2026-10-28'), 'relatorio-financeiro-2026-10-28.pdf')
  assert.equal(nomeArquivoRelatorio('../../x'), 'relatorio-financeiro-sem-data.pdf')
  assert.equal(nomeArquivoRelatorio('2026-10-28/../a'), 'relatorio-financeiro-2026-10-28.pdf')
  assert.equal(nomeArquivoRelatorio(''), 'relatorio-financeiro-sem-data.pdf')
})
