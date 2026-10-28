import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_LOCAL,
  contarAtivos,
  formAlertaVazio,
  limiteDaValidade,
  montarAlerta,
  podeCancelar,
  somarDias,
  tomDoAlerta,
  validarAlerta,
} from '../src/utils/alertaPreco.js'

const HOJE = '2026-10-28'

const form = (sobrescrever = {}) => ({
  origem: 'Belo Horizonte',
  destino: 'Lisboa',
  valorMeta: '3500,00',
  validade: '2026-12-31',
  ...sobrescrever,
})

test('alerta válido não tem erros', () => {
  assert.deepEqual(validarAlerta(form(), HOJE), {})
  assert.deepEqual(validarAlerta(form({ valorMeta: '3500.5' }), HOJE), {})
  assert.deepEqual(validarAlerta(form({ valorMeta: 'R$ 3.500,50' }), HOJE), {})
})

test('formulário vazio pede todos os campos', () => {
  assert.deepEqual(Object.keys(validarAlerta(formAlertaVazio(), HOJE)).sort(), ['destino', 'origem', 'validade', 'valorMeta'])
})

test('origem e destino: tamanho e destino diferente da origem', () => {
  assert.ok(validarAlerta(form({ origem: 'x'.repeat(MAX_LOCAL + 1) }), HOJE).origem)
  assert.equal(validarAlerta(form({ origem: 'x'.repeat(MAX_LOCAL) }), HOJE).origem, undefined)
  assert.ok(validarAlerta(form({ destino: 'x'.repeat(MAX_LOCAL + 1) }), HOJE).destino)
  assert.ok(validarAlerta(form({ origem: 'Lisboa', destino: 'LISBOA ' }), HOJE).destino)
})

test('valor da meta: positivo, até 2 casas e dentro do máximo, com mensagem própria', () => {
  for (const valorMeta of ['', '0', '0,00', '-10', '10,999', 'abc', '10000000000,00']) {
    assert.ok(validarAlerta(form({ valorMeta }), HOJE).valorMeta, valorMeta)
  }
  assert.equal(validarAlerta(form({ valorMeta: '9999999999,99' }), HOJE).valorMeta, undefined)
  assert.equal(validarAlerta(form({ valorMeta: '10,100' }), HOJE).valorMeta, undefined)
  assert.match(validarAlerta(form({ valorMeta: '' }), HOJE).valorMeta, /valor da meta/)
})

test('validade: de hoje até 365 dias, em datas reais', () => {
  assert.equal(validarAlerta(form({ validade: HOJE }), HOJE).validade, undefined)
  assert.ok(validarAlerta(form({ validade: '2026-10-27' }), HOJE).validade)
  assert.equal(validarAlerta(form({ validade: limiteDaValidade(HOJE) }), HOJE).validade, undefined)
  assert.ok(validarAlerta(form({ validade: somarDias(limiteDaValidade(HOJE), 1) }), HOJE).validade)
  assert.ok(validarAlerta(form({ validade: '2026-02-30' }), HOJE).validade)
  assert.ok(validarAlerta(form({ validade: '' }), HOJE).validade)
})

test('somar dias atravessa mês e ano, inclusive bissexto', () => {
  assert.equal(somarDias('2026-10-28', 1), '2026-10-29')
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01')
  assert.equal(somarDias('2027-12-31', 60), '2028-02-29')
  assert.equal(somarDias('2026-10-28', 365), '2027-10-28')
  assert.equal(limiteDaValidade('2026-10-28'), '2027-10-28')
})

test('montar alerta: clienteId da sessão, textos aparados e valor numérico', () => {
  assert.deepEqual(montarAlerta(form({ origem: ' BH ', destino: ' Lisboa ', valorMeta: 'R$ 3.500,50' }), 7), {
    clienteId: 7,
    origem: 'BH',
    destino: 'Lisboa',
    valorMeta: 3500.5,
    validade: '2026-12-31',
  })
})

test('só alerta ativo pode ser cancelado e conta ativos', () => {
  assert.equal(podeCancelar({ status: 'ATIVO' }), true)
  for (const status of ['ATINGIDO', 'EXPIRADO', 'CANCELADO']) assert.equal(podeCancelar({ status }), false)
  assert.equal(contarAtivos([{ status: 'ATIVO' }, { status: 'CANCELADO' }, { status: 'ATIVO' }]), 2)
  assert.equal(contarAtivos(undefined), 0)
})

test('tom do selo por status', () => {
  assert.equal(tomDoAlerta('ATIVO'), 'confirmada')
  assert.equal(tomDoAlerta('CANCELADO'), 'cancelada')
  assert.equal(tomDoAlerta('QUALQUER'), 'neutral')
})
