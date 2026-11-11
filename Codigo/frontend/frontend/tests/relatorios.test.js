import test from 'node:test'
import assert from 'node:assert/strict'
import {
  celulaCsv,
  descreverFiltros,
  diasEntre,
  filtrosPadrao,
  gerarCsv,
  linhaCsv,
  linhasDeRanking,
  montarConsulta,
  nomeArquivoRelatorio,
  paraSerieDemanda,
  paraSerieVendas,
  participacao,
  periodoPadrao,
  semResultados,
  validarFiltros,
} from '../src/utils/relatorios.js'
import { montarRelatorioPdf } from '../src/utils/relatoriosPdf.js'

const origem = {
  inicio: '2026-10-01',
  fim: '2026-10-31',
  destino: null,
  fornecedor: 'Consolidadora; "Alfa"',
  modalidade: 'AEREO',
  geradoEm: '2026-11-10T12:00:00',
  limitacoes: ['A demanda conta solicitações.', '=SOMA(A1)'],
}

const relatorio = {
  origemDados: origem,
  semResultados: false,
  mensagem: null,
  kpis: {
    solicitacoes: 3,
    solicitacoesConfirmadas: 1,
    viagensContratadas: 2,
    conversaoPercentual: 33.3,
    totalVendas: 1500.5,
    ticketMedio: 750.25,
  },
  demandaPorDestino: [
    { rotulo: 'Lisboa', valor: 2 },
    { rotulo: '@Paris', valor: 1 },
  ],
  vendasPorMes: [
    { mes: '2026-10', rotulo: 'Out/26', viagens: 2, valor: 1500.5 },
  ],
  perfilClientes: {
    totalClientes: 2,
    faixasDeValor: [
      { rotulo: 'Até R$ 2.000', valor: 2 },
      { rotulo: 'R$ 2.000,01 a R$ 5.000', valor: 0 },
      { rotulo: 'R$ 5.000,01 a R$ 10.000', valor: 0 },
      { rotulo: 'Acima de R$ 10.000', valor: 0 },
    ],
    recorrencia: [
      { rotulo: '1 viagem', valor: 2 },
      { rotulo: '2 viagens', valor: 0 },
      { rotulo: '3 ou mais viagens', valor: 0 },
    ],
  },
}

test('período padrão: primeiro dia do mês cinco meses atrás até hoje', () => {
  assert.deepEqual(periodoPadrao('2026-11-10'), { inicio: '2026-06-01', fim: '2026-11-10' })
  assert.deepEqual(periodoPadrao('2026-03-15'), { inicio: '2025-10-01', fim: '2026-03-15' })
  assert.deepEqual(periodoPadrao('2026-05-31'), { inicio: '2025-12-01', fim: '2026-05-31' })
  assert.equal(filtrosPadrao('2026-11-10').destino, '')
})

test('dias entre datas: inclui virada de mês e ano bissexto', () => {
  assert.equal(diasEntre('2026-10-01', '2026-10-01'), 0)
  assert.equal(diasEntre('2026-10-01', '2026-10-31'), 30)
  assert.equal(diasEntre('2024-01-01', '2024-12-31'), 365)
  assert.equal(diasEntre('2024-01-01', '2025-12-31'), 730)
})

test('validação do período: obrigatório, válido, ordem e limite de 731 dias', () => {
  assert.deepEqual(validarFiltros({ inicio: '2026-10-01', fim: '2026-10-31' }), {})
  assert.equal(validarFiltros({ inicio: '', fim: '2026-10-31' }).inicio, 'Informe a data inicial.')
  assert.equal(validarFiltros({ inicio: '2026-10-01', fim: '' }).fim, 'Informe a data final.')
  assert.equal(validarFiltros({ inicio: '2026-02-30', fim: '2026-10-31' }).inicio, 'Informe uma data inicial válida.')
  assert.equal(
    validarFiltros({ inicio: '2026-10-31', fim: '2026-10-01' }).fim,
    'A data final não pode ser anterior à data inicial.',
  )
  assert.deepEqual(validarFiltros({ inicio: '2024-01-01', fim: '2025-12-31' }), {})
  assert.equal(
    validarFiltros({ inicio: '2024-01-01', fim: '2026-01-02' }).fim,
    'O período deve ter no máximo 731 dias (2 anos).',
  )
})

test('consulta: só envia filtros preenchidos e codifica o texto', () => {
  assert.equal(montarConsulta({ inicio: '2026-10-01', fim: '2026-10-31', destino: '', fornecedor: '  ', modalidade: '' }), '?inicio=2026-10-01&fim=2026-10-31')
  assert.equal(
    montarConsulta({ inicio: '2026-10-01', fim: '2026-10-31', destino: 'São Paulo', fornecedor: 'A&B', modalidade: 'AEREO' }),
    '?inicio=2026-10-01&fim=2026-10-31&destino=S%C3%A3o%20Paulo&fornecedor=A%26B&modalidade=AEREO',
  )
  assert.equal(montarConsulta({}), '')
})

test('descrição dos filtros: usa Todos/Todas quando não há filtro', () => {
  assert.equal(
    descreverFiltros({ inicio: '2026-10-01', fim: '2026-10-31', destino: null, fornecedor: null, modalidade: null }),
    'Período: 01/10/2026 a 31/10/2026 · Destino: Todos · Fornecedor: Todos · Modalidade: Todas',
  )
  assert.match(descreverFiltros(origem), /Modalidade: Aéreo/)
})

test('sem resultados: ausência de relatório ou flag do servidor', () => {
  assert.equal(semResultados(null), true)
  assert.equal(semResultados({ semResultados: true }), true)
  assert.equal(semResultados({ semResultados: false }), false)
})

test('séries dos gráficos e participação', () => {
  assert.deepEqual(paraSerieDemanda(relatorio.demandaPorDestino), [
    { label: 'Lisboa', value: 2 },
    { label: '@Paris', value: 1 },
  ])
  assert.deepEqual(paraSerieVendas(relatorio.vendasPorMes), [{ label: 'Out/26', value: 1500.5 }])
  assert.deepEqual(paraSerieDemanda(undefined), [])
  assert.equal(participacao(1, 4), 25)
  assert.equal(participacao(1, 0), 0)
  assert.equal(linhasDeRanking(relatorio.demandaPorDestino, 3)[0].participacao, (2 / 3) * 100)
})

test('CSV: aspas, ponto e vírgula e quebras de linha são escapados', () => {
  assert.equal(celulaCsv('simples'), 'simples')
  assert.equal(celulaCsv('a;b'), '"a;b"')
  assert.equal(celulaCsv('diz "oi"'), '"diz ""oi"""')
  assert.equal(celulaCsv('linha1\nlinha2'), '"linha1\nlinha2"')
  assert.equal(celulaCsv(null), '')
  assert.equal(celulaCsv(undefined), '')
  assert.equal(linhaCsv(['a', 'b;c', 3]), 'a;"b;c";3')
})

test('CSV: neutraliza fórmulas no início do texto', () => {
  assert.equal(celulaCsv('=1+1'), "'=1+1")
  assert.equal(celulaCsv('+55'), "'+55")
  assert.equal(celulaCsv('-10'), "'-10")
  assert.equal(celulaCsv('@usuario'), "'@usuario")
  assert.equal(celulaCsv('\tabc'), "'\tabc")
  assert.equal(celulaCsv('\rabc'), '"\'\rabc"')
  assert.equal(celulaCsv(' =1+1'), "' =1+1")
  assert.equal(celulaCsv('2026'), '2026')
  assert.equal(celulaCsv(-5), '-5')
})

test('CSV completo: BOM, separador ;, CRLF, vírgula decimal e fórmulas neutralizadas', () => {
  const csv = gerarCsv(relatorio)
  assert.equal(csv.charCodeAt(0), 0xfeff)
  assert.ok(csv.endsWith('\r\n'))
  const linhas = csv.slice(1).split('\r\n')
  assert.equal(linhas[0], 'Relatório gerencial e de marketing - C3T Viagens')
  assert.ok(linhas.includes('Período;01/10/2026 a 31/10/2026'))
  assert.ok(linhas.includes('Destino;Todos'))
  assert.ok(linhas.includes('Fornecedor;"Consolidadora; ""Alfa"""'))
  assert.ok(linhas.includes('Modalidade;Aéreo'))
  assert.ok(linhas.includes('Conversão (%);33,3'))
  assert.ok(linhas.includes('Total vendido (R$);1500,50'))
  assert.ok(linhas.includes('Ticket médio (R$);750,25'))
  assert.ok(linhas.includes('Lisboa;2'))
  assert.ok(linhas.includes("'@Paris;1"))
  assert.ok(linhas.includes('Out/26;2;1500,50'))
  assert.ok(linhas.includes("'=SOMA(A1)"))
  assert.ok(linhas.includes('Até R$ 2.000;2'))
  assert.ok(!csv.includes('"R$'))
})

test('CSV não traz dados pessoais', () => {
  const csv = gerarCsv(relatorio).toLowerCase()
  for (const termo of ['cpf', 'e-mail', 'telefone', 'documento']) {
    assert.ok(!csv.includes(termo), termo)
  }
})

test('nome do arquivo usa o período do relatório', () => {
  assert.equal(nomeArquivoRelatorio(origem, 'csv'), 'relatorio-gerencial-2026-10-01-a-2026-10-31.csv')
  assert.equal(nomeArquivoRelatorio(origem, 'pdf'), 'relatorio-gerencial-2026-10-01-a-2026-10-31.pdf')
})

test('PDF: monta documento paisagem com várias páginas e rodapé numerado', async () => {
  const doc = await montarRelatorioPdf(relatorio)
  assert.ok(doc.getNumberOfPages() >= 2)
  assert.equal(doc.internal.pageSize.getWidth() > doc.internal.pageSize.getHeight(), true)
})

test('PDF: período longo (25 meses) continua em novas páginas sem falhar', async () => {
  const meses = Array.from({ length: 25 }, (_, indice) => ({
    mes: `m${indice}`,
    rotulo: `Mês ${indice + 1}`,
    viagens: indice,
    valor: indice * 10,
  }))
  const doc = await montarRelatorioPdf({ ...relatorio, vendasPorMes: meses })
  assert.ok(doc.getNumberOfPages() >= 3)
})
