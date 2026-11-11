import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FORM_PACOTE_INICIAL,
  calcularVolta,
  dadosDoPacote,
  descreverJanela,
  formDoPacote,
  itensDaLista,
  menorDataDeIda,
  pacoteVencido,
  situacaoDoPacote,
  validarNoites,
  validarPacote,
  validarSolicitacaoPacote,
  valorEstimado,
} from '../src/utils/pacote.js'

const HOJE = '2026-10-29'

const formValido = {
  ...FORM_PACOTE_INICIAL,
  nome: 'Semana em Lisboa',
  destino: 'Lisboa',
  duracaoNoites: '7',
  modalTransporte: 'AEREO',
  valorPorPessoa: '5990.00',
}

test('pacote: formulário mínimo é válido', () => {
  assert.deepEqual(validarPacote(formValido), {})
})

test('pacote: exige nome, destino, noites, modal e valor', () => {
  const erros = validarPacote(FORM_PACOTE_INICIAL)
  assert.deepEqual(Object.keys(erros).sort(), ['destino', 'duracaoNoites', 'modalTransporte', 'nome', 'valorPorPessoa'])
})

test('pacote: noites aceitam inteiros de 1 a 90', () => {
  for (const valor of ['1', '7', '90', 14]) assert.equal(validarNoites(valor), null, String(valor))
  for (const valor of ['', '0', '91', '2.5', 'abc', '-3', null, undefined]) assert.ok(validarNoites(valor), String(valor))
})

test('pacote: valor por pessoa usa o texto do campo e recusa fração de centavo', () => {
  assert.match(validarPacote({ ...formValido, valorPorPessoa: '' }).valorPorPessoa, /valor por pessoa/)
  assert.ok(validarPacote({ ...formValido, valorPorPessoa: '10.999' }).valorPorPessoa)
  assert.ok(validarPacote({ ...formValido, valorPorPessoa: '0' }).valorPorPessoa)
  assert.equal(validarPacote({ ...formValido, valorPorPessoa: '1500.5' }).valorPorPessoa, undefined)
})

test('pacote: limites de tamanho e janela de datas', () => {
  assert.ok(validarPacote({ ...formValido, nome: 'x'.repeat(121) }).nome)
  assert.ok(validarPacote({ ...formValido, descricao: 'x'.repeat(2001) }).descricao)
  assert.ok(validarPacote({ ...formValido, disponivelDe: '2026-12-10', disponivelAte: '2026-12-01' }).disponivelAte)
  assert.deepEqual(validarPacote({ ...formValido, disponivelDe: '2026-12-01', disponivelAte: '2026-12-01' }), {})
  assert.ok(validarPacote({ ...formValido, disponivelDe: '2026-02-31' }).disponivelDe)
})

test('pacote: dadosDoPacote converte tipos e vazios viram null', () => {
  const dados = dadosDoPacote({ ...formValido, nome: '  Semana em Lisboa ', descricao: '  ', companhia: 'TAP' })
  assert.equal(dados.nome, 'Semana em Lisboa')
  assert.equal(dados.descricao, null)
  assert.equal(dados.companhia, 'TAP')
  assert.equal(dados.duracaoNoites, 7)
  assert.equal(dados.valorPorPessoa, 5990)
  assert.equal(dados.disponivelDe, null)
  assert.equal(dados.ativo, true)
})

test('pacote: formDoPacote é o inverso de dadosDoPacote para os campos preenchidos', () => {
  const api = {
    nome: 'A', destino: 'B', descricao: null, duracaoNoites: 5, modalTransporte: 'RODOVIARIO', companhia: null,
    fornecedorNome: 'F', valorPorPessoa: 1200.5, itensIncluidos: null, disponivelDe: '2026-11-01',
    disponivelAte: null, ativo: false,
  }
  const form = formDoPacote(api)
  assert.equal(form.duracaoNoites, '5')
  assert.equal(form.valorPorPessoa, '1200.5')
  assert.equal(form.descricao, '')
  assert.equal(form.ativo, false)
  assert.deepEqual(validarPacote(form), {})
})

test('pacote: vencido só quando a data final já passou', () => {
  assert.equal(pacoteVencido({ disponivelAte: '2026-10-28' }, HOJE), true)
  assert.equal(pacoteVencido({ disponivelAte: HOJE }, HOJE), false)
  assert.equal(pacoteVencido({ disponivelAte: null }, HOJE), false)
})

test('pacote: situação dá prioridade ao vencimento', () => {
  assert.equal(situacaoDoPacote({ ativo: true, disponivelAte: null }, HOJE), 'ATIVO')
  assert.equal(situacaoDoPacote({ ativo: false, disponivelAte: null }, HOJE), 'INATIVO')
  assert.equal(situacaoDoPacote({ ativo: true, disponivelAte: '2026-01-01' }, HOJE), 'VENCIDO')
  assert.equal(situacaoDoPacote({ ativo: false, disponivelAte: '2026-01-01' }, HOJE), 'VENCIDO')
})

test('pacote: descreve a janela de saídas', () => {
  assert.equal(descreverJanela({ disponivelDe: '2026-12-01', disponivelAte: '2027-01-15' }), 'Saídas de 01/12/2026 a 15/01/2027')
  assert.equal(descreverJanela({ disponivelDe: '2026-12-01', disponivelAte: null }), 'Saídas a partir de 01/12/2026')
  assert.equal(descreverJanela({ disponivelDe: null, disponivelAte: '2027-01-15' }), 'Saídas até 15/01/2027')
  assert.equal(descreverJanela({ disponivelDe: null, disponivelAte: null }), null)
})

test('pacote: data de volta = ida + noites, inclusive na virada de mês e ano', () => {
  assert.equal(calcularVolta('2026-12-28', 7), '2027-01-04')
  assert.equal(calcularVolta('2028-02-27', 2), '2028-02-29')
  assert.equal(calcularVolta('', 7), '')
  assert.equal(calcularVolta('2026-02-31', 7), '')
})

test('pacote: valor estimado é por pessoa x passageiros, sem erro de ponto flutuante', () => {
  assert.equal(valorEstimado({ valorPorPessoa: 5990 }, 2), 11980)
  assert.equal(valorEstimado({ valorPorPessoa: 0.1 }, 3), 0.3)
  assert.equal(valorEstimado({ valorPorPessoa: 19.99 }, 3), 59.97)
  assert.equal(valorEstimado({ valorPorPessoa: 100 }, 0), null)
  assert.equal(valorEstimado({ valorPorPessoa: 100 }, '2.5'), null)
})

test('pacote: menor data de ida respeita hoje e o início da janela', () => {
  assert.equal(menorDataDeIda({ disponivelDe: null }, HOJE), HOJE)
  assert.equal(menorDataDeIda({ disponivelDe: '2026-01-01' }, HOJE), HOJE)
  assert.equal(menorDataDeIda({ disponivelDe: '2026-12-01' }, HOJE), '2026-12-01')
})

test('pacote: solicitação valida data dentro da janela e passageiros', () => {
  const pacote = { disponivelDe: '2026-12-01', disponivelAte: '2026-12-31' }
  const base = { dataIda: '2026-12-10', numPassageiros: 2, observacoes: '' }

  assert.deepEqual(validarSolicitacaoPacote(base, pacote, HOJE), {})
  assert.deepEqual(validarSolicitacaoPacote({ ...base, dataIda: '2026-12-01' }, pacote, HOJE), {})
  assert.deepEqual(validarSolicitacaoPacote({ ...base, dataIda: '2026-12-31' }, pacote, HOJE), {})
  assert.ok(validarSolicitacaoPacote({ ...base, dataIda: '2026-11-30' }, pacote, HOJE).dataIda)
  assert.ok(validarSolicitacaoPacote({ ...base, dataIda: '2027-01-01' }, pacote, HOJE).dataIda)
  assert.ok(validarSolicitacaoPacote({ ...base, dataIda: '' }, pacote, HOJE).dataIda)
  assert.ok(validarSolicitacaoPacote({ ...base, dataIda: '2026-10-01' }, {}, HOJE).dataIda)
  assert.ok(validarSolicitacaoPacote({ ...base, numPassageiros: 31 }, pacote, HOJE).numPassageiros)
  assert.ok(validarSolicitacaoPacote({ ...base, numPassageiros: 1.5 }, pacote, HOJE).numPassageiros)
  assert.ok(validarSolicitacaoPacote({ ...base, observacoes: 'x'.repeat(501) }, pacote, HOJE).observacoes)
})

test('pacote: lista de itens ignora linhas vazias e marcadores', () => {
  assert.deepEqual(itensDaLista('- Aéreo\n• Hotel 4 estrelas\n\n  * Traslados  \r\nSeguro'), [
    'Aéreo',
    'Hotel 4 estrelas',
    'Traslados',
    'Seguro',
  ])
  assert.deepEqual(itensDaLista(null), [])
})