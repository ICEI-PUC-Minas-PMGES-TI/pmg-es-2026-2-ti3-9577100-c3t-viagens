import test from 'node:test'
import assert from 'node:assert/strict'
import { validarPassageiros, solicitacaoAberta } from '../src/utils/solicitacao.js'

test('passageiros: aceita inteiros de 1 a 30', () => {
  for (const valor of [1, 2, 30, '1', '2', '30', '2.0']) {
    assert.equal(validarPassageiros(valor), null, String(valor))
  }
})

test('passageiros: rejeita fracoes e entradas fora do intervalo', () => {
  for (const valor of ['1.2', '1.5', '29.999', '1,2', 0, -1, 31, '', 'abc', Infinity, NaN, undefined, null]) {
    assert.ok(validarPassageiros(valor), String(valor))
  }
})

test('apenas pendentes e em analise permitem editar ou excluir', () => {
  assert.equal(solicitacaoAberta('PENDENTE'), true)
  assert.equal(solicitacaoAberta('EM_ANALISE'), true)
  for (const status of ['CONFIRMADA', 'CANCELADA', null, undefined, 'OUTRO']) {
    assert.equal(solicitacaoAberta(status), false)
  }
})
