import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_FILTROS,
  MAX_LOCAL,
  formCotacaoVazio,
  montarConsulta,
  resultadoExigeFluxoManual,
  tituloDoResultado,
  validarConsulta,
} from '../src/utils/cotacao.js'

const HOJE = '2026-10-28'

const form = (sobrescrever = {}) => ({
  origem: 'Belo Horizonte',
  destino: 'Lisboa',
  dataIda: '2026-12-10',
  dataVolta: '2026-12-20',
  filtros: 'sem escala',
  ...sobrescrever,
})

test('consulta válida não tem erros, com e sem volta e filtros', () => {
  assert.deepEqual(validarConsulta(form(), HOJE), {})
  assert.deepEqual(validarConsulta(form({ dataVolta: '', filtros: '' }), HOJE), {})
})

test('formulário vazio pede origem, destino e ida', () => {
  assert.deepEqual(Object.keys(validarConsulta(formCotacaoVazio(), HOJE)).sort(), ['dataIda', 'destino', 'origem'])
})

test('origem e destino: tamanho máximo e destino diferente da origem sem diferenciar maiúsculas', () => {
  assert.ok(validarConsulta(form({ origem: 'x'.repeat(MAX_LOCAL + 1) }), HOJE).origem)
  assert.equal(validarConsulta(form({ origem: 'x'.repeat(MAX_LOCAL) }), HOJE).origem, undefined)
  assert.ok(validarConsulta(form({ destino: 'x'.repeat(MAX_LOCAL + 1) }), HOJE).destino)
  assert.ok(validarConsulta(form({ origem: 'Lisboa', destino: ' lisboa ' }), HOJE).destino)
  assert.ok(validarConsulta(form({ origem: '   ' }), HOJE).origem)
})

test('data de ida: obrigatória, válida e não anterior a hoje', () => {
  assert.equal(validarConsulta(form({ dataIda: HOJE, dataVolta: '' }), HOJE).dataIda, undefined)
  assert.ok(validarConsulta(form({ dataIda: '2026-10-27', dataVolta: '' }), HOJE).dataIda)
  assert.ok(validarConsulta(form({ dataIda: '2026-02-30', dataVolta: '' }), HOJE).dataIda)
  assert.ok(validarConsulta(form({ dataIda: '' }), HOJE).dataIda)
})

test('data de volta: estritamente posterior à ida', () => {
  assert.ok(validarConsulta(form({ dataVolta: '2026-12-10' }), HOJE).dataVolta)
  assert.ok(validarConsulta(form({ dataVolta: '2026-12-09' }), HOJE).dataVolta)
  assert.ok(validarConsulta(form({ dataVolta: '2026-13-01' }), HOJE).dataVolta)
  assert.equal(validarConsulta(form({ dataVolta: '2026-12-11' }), HOJE).dataVolta, undefined)
})

test('filtros: até 300 caracteres', () => {
  assert.equal(validarConsulta(form({ filtros: 'x'.repeat(MAX_FILTROS) }), HOJE).filtros, undefined)
  assert.ok(validarConsulta(form({ filtros: 'x'.repeat(MAX_FILTROS + 1) }), HOJE).filtros)
})

test('montar consulta: apara textos e troca vazios por nulo', () => {
  assert.deepEqual(montarConsulta(form({ origem: ' BH ', destino: ' Lisboa ', dataVolta: '', filtros: '  ' })), {
    origem: 'BH',
    destino: 'Lisboa',
    dataIda: '2026-12-10',
    dataVolta: null,
    filtros: null,
  })
  assert.deepEqual(montarConsulta(form()).dataVolta, '2026-12-20')
})

test('resultado: título e necessidade do fluxo manual', () => {
  assert.equal(tituloDoResultado('OK'), 'Tarifas encontradas')
  assert.equal(tituloDoResultado('SEM_RESULTADOS'), 'Nenhuma tarifa encontrada')
  assert.equal(tituloDoResultado('INDISPONIVEL'), 'Consulta indisponível')
  assert.equal(resultadoExigeFluxoManual('OK'), false)
  assert.equal(resultadoExigeFluxoManual('INDISPONIVEL'), true)
  assert.equal(resultadoExigeFluxoManual('SEM_RESULTADOS'), true)
})
