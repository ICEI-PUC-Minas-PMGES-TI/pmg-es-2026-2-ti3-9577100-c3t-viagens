import test from 'node:test'
import assert from 'node:assert/strict'
import { anosDisponiveis, melhorMes, paraSerie, participacaoNoAno, semReceita, variacaoPercentual } from '../src/utils/receitas.js'

const meses = [
  { mes: 1, rotulo: 'Jan', valor: 1000 },
  { mes: 2, rotulo: 'Fev', valor: 2500.5 },
  { mes: 3, rotulo: 'Mar', valor: 0 },
  { mes: 4, rotulo: 'Abr', valor: 2500.5 },
]

test('anos disponíveis: do atual para trás, limitado a 2000..2100', () => {
  assert.deepEqual(anosDisponiveis(2026), [2026, 2025, 2024, 2023, 2022, 2021])
  assert.deepEqual(anosDisponiveis(2026, 2), [2026, 2025])
  assert.deepEqual(anosDisponiveis(2002), [2002, 2001, 2000])
  assert.deepEqual(anosDisponiveis(2200), [])
})

test('variação percentual: positiva, negativa, zero e base zerada', () => {
  assert.equal(variacaoPercentual(1500, 1000), 50)
  assert.equal(variacaoPercentual(500, 1000), -50)
  assert.equal(variacaoPercentual(1000, 1000), 0)
  assert.equal(variacaoPercentual(1000, 0), null)
  assert.equal(variacaoPercentual(0, 0), null)
  assert.equal(variacaoPercentual(1000, null), null)
  assert.equal(variacaoPercentual(0.3, 0.1), 200)
})

test('série do gráfico: rótulo e valor numérico por mês', () => {
  assert.deepEqual(paraSerie(meses).slice(0, 2), [
    { label: 'Jan', value: 1000 },
    { label: 'Fev', value: 2500.5 },
  ])
  assert.deepEqual(paraSerie(undefined), [])
  assert.deepEqual(paraSerie([{ mes: 1, rotulo: 'Jan', valor: null }]), [{ label: 'Jan', value: 0 }])
})

test('melhor mês: o maior valor, o primeiro em caso de empate, nulo sem receita', () => {
  assert.deepEqual(melhorMes(meses), { rotulo: 'Fev', mes: 2, centavos: 250050 })
  assert.equal(melhorMes([{ mes: 1, rotulo: 'Jan', valor: 0 }]), null)
  assert.equal(melhorMes([]), null)
  assert.equal(melhorMes(undefined), null)
})

test('participação no ano em centavos', () => {
  assert.equal(participacaoNoAno(250, 1000), 25)
  assert.equal(participacaoNoAno(0.1, 0.4), 25)
  assert.equal(participacaoNoAno(100, 0), 0)
  assert.equal(participacaoNoAno(100, null), 0)
})

test('sem receita: resumo ausente ou com total zero', () => {
  assert.equal(semReceita(undefined), true)
  assert.equal(semReceita({ totalAno: 0, meses: [] }), true)
  assert.equal(semReceita({ totalAno: 0.01, meses: [] }), false)
})
