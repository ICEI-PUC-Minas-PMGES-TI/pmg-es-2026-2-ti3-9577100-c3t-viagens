import test from 'node:test'
import assert from 'node:assert/strict'
import {
  JUSTIFICATIVA_MAX,
  JUSTIFICATIVA_MIN,
  ROTULO_TIPO_HISTORICO,
  baseDaEstimativa,
  estaCalculada,
  estimarAjuste,
  formAjusteVazio,
  formatarPercentual,
  lerPercentualDoAjuste,
  montarAjuste,
  pendenciaBloqueante,
  podeAjustar,
  podeRecalcular,
  precisaDefinirRegra,
  rotaDaComissao,
  situacaoDaComissao,
  temAjusteAtivo,
  validarAjuste,
  viagemIdValido,
  valorEstimado,
} from '../src/utils/comissao.js'

function comissao(sobrescrever = {}) {
  return {
    viagemId: 7,
    status: 'CALCULADA',
    campo: null,
    motivo: null,
    viagemCancelada: false,
    desatualizada: false,
    percentualAjuste: null,
    ...sobrescrever,
  }
}

test('rotaDaComissao monta o caminho da Tela 07', () => {
  assert.equal(rotaDaComissao(7), '/admin/reservas/viagens/7/comissao')
})

test('lerPercentualDoAjuste aceita vírgula e ponto, até duas casas', () => {
  assert.deepEqual(lerPercentualDoAjuste('15'), { valor: 15 })
  assert.deepEqual(lerPercentualDoAjuste('12,5'), { valor: 12.5 })
  assert.deepEqual(lerPercentualDoAjuste('12.55'), { valor: 12.55 })
  assert.deepEqual(lerPercentualDoAjuste(' 0 '), { valor: 0 })
  assert.deepEqual(lerPercentualDoAjuste('100'), { valor: 100 })
  assert.deepEqual(lerPercentualDoAjuste('10,50'), { valor: 10.5 })
})

test('lerPercentualDoAjuste recusa vazio, texto, negativo, acima de 100 e mais de duas casas', () => {
  assert.match(lerPercentualDoAjuste('').erro, /Informe o percentual do ajuste/)
  assert.match(lerPercentualDoAjuste(null).erro, /Informe o percentual do ajuste/)
  assert.match(lerPercentualDoAjuste('abc').erro, /percentual válido/)
  assert.match(lerPercentualDoAjuste('-1').erro, /percentual válido/)
  assert.match(lerPercentualDoAjuste('100,01').erro, /entre 0 e 100/)
  assert.match(lerPercentualDoAjuste('101').erro, /entre 0 e 100/)
  assert.match(lerPercentualDoAjuste('10,001').erro, /duas casas decimais/)
})

test('validarAjuste exige percentual e justificativa dentro dos limites', () => {
  assert.deepEqual(validarAjuste({ percentual: '15', justificativa: 'Promoção de fim de ano' }), {})
  assert.equal(JUSTIFICATIVA_MIN, 5)
  assert.equal(JUSTIFICATIVA_MAX, 300)

  const vazio = validarAjuste(formAjusteVazio())
  assert.match(vazio.percentual, /Informe o percentual/)
  assert.match(vazio.justificativa, /Informe a justificativa/)

  assert.match(validarAjuste({ percentual: '10', justificativa: '  abc ' }).justificativa, /ao menos 5/)
  assert.deepEqual(validarAjuste({ percentual: '10', justificativa: 'abcde' }), {})
  assert.match(validarAjuste({ percentual: '10', justificativa: 'a'.repeat(301) }).justificativa, /no máximo 300/)
  assert.deepEqual(validarAjuste({ percentual: '10', justificativa: 'a'.repeat(300) }), {})
  assert.match(validarAjuste({ percentual: '150', justificativa: 'Promoção válida' }).percentual, /entre 0 e 100/)
})

test('montarAjuste converte o percentual e aparas os textos', () => {
  assert.deepEqual(montarAjuste({ percentual: '12,5', justificativa: '  Promoção do mês  ' }, '  Ana  '), {
    percentual: 12.5,
    justificativa: 'Promoção do mês',
    responsavel: 'Ana',
  })
})

test('valorEstimado arredonda meio centavo para cima, como o servidor', () => {
  assert.equal(valorEstimado(5990, 12.5), 748.75)
  assert.equal(valorEstimado(0.01, 50), 0.01)
  assert.equal(valorEstimado(0.01, 10), 0)
  assert.equal(valorEstimado(100, 33.33), 33.33)
  assert.equal(valorEstimado(5990, 0), 0)
  assert.equal(valorEstimado(5990, 100), 5990)
  assert.equal(valorEstimado(9999999999.99, 100), 9999999999.99)
  assert.equal(valorEstimado('5990.00', '15'), 898.5)
})

test('valorEstimado devolve nulo para entradas inválidas', () => {
  assert.equal(valorEstimado(null, 10), null)
  assert.equal(valorEstimado(100, 'abc'), null)
  assert.equal(valorEstimado(100, -1), null)
  assert.equal(valorEstimado(100, 100.01), null)
  assert.equal(valorEstimado(-5, 10), null)
})

test('formatarPercentual usa vírgula e até duas casas', () => {
  assert.equal(formatarPercentual(12.5), '12,5%')
  assert.equal(formatarPercentual(15), '15%')
  assert.equal(formatarPercentual('12.50'), '12,5%')
  assert.equal(formatarPercentual(33.33), '33,33%')
  assert.equal(formatarPercentual(0), '0%')
  assert.equal(formatarPercentual(null), '—')
  assert.equal(formatarPercentual(undefined), '—')
  assert.equal(formatarPercentual('abc'), '—')
})

test('rótulos do histórico cobrem os três tipos', () => {
  assert.equal(ROTULO_TIPO_HISTORICO.CALCULO, 'Cálculo')
  assert.equal(ROTULO_TIPO_HISTORICO.RECALCULO, 'Recálculo')
  assert.equal(ROTULO_TIPO_HISTORICO.AJUSTE, 'Ajuste promocional')
})

test('temAjusteAtivo olha só o percentual de ajuste', () => {
  assert.equal(temAjusteAtivo(comissao()), false)
  assert.equal(temAjusteAtivo(comissao({ percentualAjuste: 0 })), true)
  assert.equal(temAjusteAtivo(comissao({ percentualAjuste: 15 })), true)
  assert.equal(temAjusteAtivo(null), false)
})

test('podeAjustar exige comissão calculada e viagem ativa', () => {
  assert.equal(podeAjustar(comissao()), true)
  assert.equal(podeAjustar(comissao({ viagemCancelada: true })), false)
  assert.equal(podeAjustar(comissao({ status: 'PENDENTE' })), false)
  assert.equal(estaCalculada(comissao()), true)
  assert.equal(estaCalculada(null), false)
})

test('podeRecalcular bloqueia viagem cancelada e pendência de regra, mas permite o primeiro cálculo', () => {
  assert.equal(podeRecalcular(comissao()), true)
  assert.equal(podeRecalcular(comissao({ status: 'PENDENTE', campo: null })), true)
  assert.equal(podeRecalcular(comissao({ status: 'PENDENTE', campo: 'fornecedorId' })), false)
  assert.equal(podeRecalcular(comissao({ viagemCancelada: true })), false)
  assert.equal(podeRecalcular(null), false)
})

test('precisaDefinirRegra só vale para pendência de fornecedor ou percentual', () => {
  assert.equal(precisaDefinirRegra(comissao({ status: 'PENDENTE', campo: 'fornecedorId' })), true)
  assert.equal(precisaDefinirRegra(comissao({ status: 'PENDENTE', campo: 'percentualComissao' })), true)
  assert.equal(precisaDefinirRegra(comissao({ status: 'PENDENTE', campo: 'valor' })), false)
  assert.equal(precisaDefinirRegra(comissao({ status: 'PENDENTE', campo: null })), false)
  assert.equal(precisaDefinirRegra(comissao()), false)
  assert.equal(pendenciaBloqueante(comissao({ status: 'PENDENTE', campo: 'valor' })), true)
})

test('situacaoDaComissao escolhe o rótulo mais relevante', () => {
  assert.equal(situacaoDaComissao(null), null)
  assert.equal(situacaoDaComissao(comissao()).rotulo, 'Calculada')
  assert.equal(situacaoDaComissao(comissao({ percentualAjuste: 15 })).rotulo, 'Com ajuste')
  assert.equal(situacaoDaComissao(comissao({ desatualizada: true })).rotulo, 'Desatualizada')
  assert.equal(situacaoDaComissao(comissao({ status: 'PENDENTE' })).rotulo, 'Pendente')
  assert.equal(situacaoDaComissao(comissao({ viagemCancelada: true })).rotulo, 'Viagem cancelada')
})

test('viagemIdValido aceita só inteiros positivos escritos com dígitos', () => {
  assert.equal(viagemIdValido('7'), true)
  assert.equal(viagemIdValido(7), true)
  assert.equal(viagemIdValido('007'), true)
  assert.equal(viagemIdValido('0'), false)
  assert.equal(viagemIdValido('-1'), false)
  assert.equal(viagemIdValido('1.5'), false)
  assert.equal(viagemIdValido('abc'), false)
  assert.equal(viagemIdValido('7/../x'), false)
  assert.equal(viagemIdValido('7?x=1'), false)
  assert.equal(viagemIdValido(' 7'), false)
  assert.equal(viagemIdValido(''), false)
  assert.equal(viagemIdValido(null), false)
  assert.equal(viagemIdValido(undefined), false)
  assert.equal(viagemIdValido('99999999999999999999'), false)
})

test('baseDaEstimativa usa a base do cálculo quando a comissão está em dia', () => {
  assert.equal(baseDaEstimativa(comissao({ baseCalculo: 5000, valorViagem: 5990 })), 5000)
  assert.equal(baseDaEstimativa(comissao({ baseCalculo: '5000.00', valorViagem: 5990, desatualizada: false })), 5000)
})

test('baseDaEstimativa usa o valor atual da viagem quando a comissão está desatualizada', () => {
  assert.equal(baseDaEstimativa(comissao({ baseCalculo: 5000, valorViagem: 5990, desatualizada: true })), 5990)
  assert.equal(baseDaEstimativa(comissao({ baseCalculo: 5000, valorViagem: null, desatualizada: true })), 5000)
})

test('baseDaEstimativa devolve nulo sem comissão ou sem base', () => {
  assert.equal(baseDaEstimativa(null), null)
  assert.equal(baseDaEstimativa(comissao({ baseCalculo: null, valorViagem: null })), null)
})

test('estimarAjuste calcula sobre a base do cálculo quando em dia', () => {
  const emDia = comissao({ baseCalculo: 5000, valorViagem: 5990, desatualizada: false })

  assert.equal(estimarAjuste(emDia, '15'), 750)
  assert.equal(estimarAjuste(emDia, '12,5'), 625)
})

test('estimarAjuste calcula sobre o valor atual da viagem quando desatualizada, como o servidor', () => {
  const desatualizada = comissao({ baseCalculo: 5000, valorViagem: 5990, desatualizada: true })

  assert.equal(estimarAjuste(desatualizada, '15'), 898.5)
  assert.equal(estimarAjuste(desatualizada, '0'), 0)
})

test('estimarAjuste devolve nulo para percentual inválido ou comissão sem base', () => {
  const emDia = comissao({ baseCalculo: 5000, valorViagem: 5990 })

  assert.equal(estimarAjuste(emDia, ''), null)
  assert.equal(estimarAjuste(emDia, 'abc'), null)
  assert.equal(estimarAjuste(emDia, '101'), null)
  assert.equal(estimarAjuste(null, '15'), null)
  assert.equal(estimarAjuste(comissao({ baseCalculo: null, valorViagem: null }), '15'), null)
})
