import test from 'node:test'
import assert from 'node:assert/strict'
import { FORM_INICIAL, fornecedorIdDoForm, validar, validarValor, dataValida, hoje } from '../src/utils/viagem.js'

const form = {
  ...FORM_INICIAL, destino: 'Recife', dataIda: '2099-12-01', dataVolta: '2099-12-10',
  modalTransporte: 'AEREO', companhia: 'Azul', fornecedorNome: 'Fornecedor', valor: '1500.00',
}
const cliente = { id: 1 }

test('UC03: informa todos os campos obrigatorios sem alterar o formulario', () => {
  const entrada = { ...FORM_INICIAL }
  assert.deepEqual(Object.keys(validar(entrada, null)).sort(),
    ['clienteId', 'destino', 'dataIda', 'modalTransporte', 'companhia', 'fornecedorNome', 'valor'].sort())
  assert.deepEqual(entrada, FORM_INICIAL)
})

test('cadastro valido, volta opcional e todas as modalidades conhecidas', () => {
  for (const modalTransporte of ['AEREO', 'RODOVIARIO', 'MARITIMO', 'OUTRO']) {
    assert.deepEqual(validar({ ...form, modalTransporte, dataVolta: '' }, cliente), {})
  }
  assert.ok(validar({ ...form, modalTransporte: 'INVALIDO' }, cliente).modalTransporte)
})

test('cliente precisa ter ID positivo e inteiro', () => {
  for (const id of [null, undefined, 0, -1, 1.5, NaN, Infinity, 'abc', Number.MAX_SAFE_INTEGER + 1]) {
    assert.ok(validar(form, { id }).clienteId, String(id))
  }
  assert.deepEqual(validar(form, { id: '1' }), {})
})

test('campos de texto vazios e limites de tamanho', () => {
  for (const [campo, limite] of [['destino', 120], ['companhia', 120], ['fornecedorNome', 150]]) {
    assert.ok(validar({ ...form, [campo]: '   ' }, cliente)[campo])
    assert.equal(validar({ ...form, [campo]: 'a'.repeat(limite) }, cliente)[campo], undefined)
    assert.ok(validar({ ...form, [campo]: 'a'.repeat(limite + 1) }, cliente)[campo])
  }
})

test('calendario rejeita datas impossiveis e respeita anos bissextos', () => {
  for (const data of ['2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01', '0000-01-01', '20/10/2026', '2026-1-1']) {
    assert.equal(dataValida(data), false, data)
  }
  for (const data of ['2024-02-29', '2000-02-29', '2099-12-01']) assert.equal(dataValida(data), true, data)
  assert.equal(dataValida('1900-02-29'), false)
})

test('valida ida e volta e impede ida passada no cadastro', () => {
  assert.ok(validar({ ...form, dataIda: '2026-02-30' }, cliente).dataIda)
  assert.ok(validar({ ...form, dataVolta: '2099-02-30' }, cliente).dataVolta)
  for (const dataVolta of ['2099-11-30', '2099-12-01']) assert.ok(validar({ ...form, dataVolta }, cliente).dataVolta)
  assert.ok(validar({ ...form, dataIda: '2001-01-01' }, cliente).dataIda)
})

test('edicao permite manter a ida original passada, mas rejeita outra data passada', () => {
  assert.deepEqual(validar({ ...form, dataIda: '2001-01-01', dataVolta: '2001-01-02' }, null, '2001-01-01'), {})
  assert.ok(validar({ ...form, dataIda: '2001-01-02' }, null, '2001-01-01').dataIda)
})

test('hoje usa Sao Paulo, inclusive depois da virada em UTC', () => {
  assert.equal(hoje(new Date('2026-10-20T02:59:59Z')), '2026-10-19')
  assert.equal(hoje(new Date('2026-10-20T03:00:00Z')), '2026-10-20')
})

test('valor aceita centavos exatos, limite da coluna e zeros sem fracao adicional', () => {
  for (const valor of ['0.01', '1', '10.2', '10.23', '10.2300', '0001.20', '9999999999.99']) {
    assert.equal(validarValor(valor), null, valor)
  }
})

test('valor rejeita fracao de centavo sem esconder digitos na conversao para Number', () => {
  for (const valor of ['0.001', '10.231', '1.0000000000000000001', '9999999999.990000001']) {
    assert.match(validarValor(valor), /casas decimais/, valor)
  }
})

test('valor rejeita zero, negativos, ausencia, formato invalido e estouro', () => {
  for (const valor of ['', null, undefined, '0', '0.00', '-1', '10000000000', 'abc', 'NaN', 'Infinity', '1e309', '1,20', '1.000,00']) {
    assert.ok(validarValor(valor), String(valor))
  }
})

test('valor invalido bloqueia tanto cadastro como edicao e conserva os dados', () => {
  const entrada = { ...form, valor: '10.231' }
  assert.ok(validar(entrada, cliente).valor)
  assert.ok(validar(entrada, null, form.dataIda).valor)
  assert.equal(entrada.valor, '10.231')
})

test('UC13: com fornecedor cadastrado o nome em texto deixa de ser obrigatorio', () => {
  const semNome = { ...form, fornecedorNome: '' }
  assert.ok(validar(semNome, cliente).fornecedorNome)
  assert.deepEqual(validar({ ...semNome, fornecedorId: '7' }, cliente), {})
  assert.deepEqual(validar({ ...semNome, fornecedorId: 7 }, cliente), {})
  assert.deepEqual(validar({ ...semNome, fornecedorId: '7' }, null, form.dataIda), {})
})

test('UC13: sem fornecedor cadastrado o nome em texto continua obrigatorio e limitado', () => {
  for (const fornecedorId of ['', null, undefined, '0', '-1', 'abc', '1.5']) {
    assert.ok(validar({ ...form, fornecedorId, fornecedorNome: '  ' }, cliente).fornecedorNome, String(fornecedorId))
  }
  assert.ok(validar({ ...form, fornecedorId: '', fornecedorNome: 'a'.repeat(151) }, cliente).fornecedorNome)
  assert.deepEqual(validar({ ...form, fornecedorId: '' }, cliente), {})
  assert.deepEqual(validar({ ...form }, cliente), {})
})

test('UC13: fornecedorIdDoForm devolve o id positivo ou nulo', () => {
  assert.equal(fornecedorIdDoForm({ fornecedorId: '12' }), 12)
  assert.equal(fornecedorIdDoForm({ fornecedorId: 12 }), 12)
  for (const fornecedorId of ['', null, undefined, '0', '-3', 'abc', '2.5']) {
    assert.equal(fornecedorIdDoForm({ fornecedorId }), null, String(fornecedorId))
  }
  assert.equal(fornecedorIdDoForm(null), null)
  assert.equal(FORM_INICIAL.fornecedorId, '')
})
