import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_TENTATIVAS,
  filtrarPorStatus,
  juntarComViagens,
  orientacaoDoLembrete,
  ordenarPorPendencia,
  resumirLembretes,
  tomDoLembrete,
} from '../src/utils/lembretes.js'

const lembrete = (id, viagemId, status, extra = {}) => ({
  id,
  viagemId,
  status,
  tentativas: 1,
  ultimaTentativaEm: '2026-10-28T08:00:00',
  enviadoEm: status === 'ENVIADO' ? '2026-10-28T08:00:01' : null,
  ...extra,
})

test('resumo: conta cada status e o total, ignorando status desconhecido no detalhe', () => {
  const resumo = resumirLembretes([
    lembrete(1, 10, 'ENVIADO'),
    lembrete(2, 11, 'FALHA'),
    lembrete(3, 12, 'FALHA'),
    lembrete(4, 13, 'SEM_EMAIL'),
    lembrete(5, 14, 'OUTRO'),
  ])

  assert.deepEqual(resumo, { ENVIADO: 1, FALHA: 2, SEM_EMAIL: 1, total: 5 })
  assert.deepEqual(resumirLembretes(undefined), { ENVIADO: 0, FALHA: 0, SEM_EMAIL: 0, total: 0 })
})

test('junta com as viagens e mantém "sem viagem" quando não encontra', () => {
  const linhas = juntarComViagens(
    [lembrete(1, 10, 'FALHA'), lembrete(2, 99, 'ENVIADO')],
    [{ id: 10, destino: 'Lisboa', dataIda: '2026-12-01' }],
  )

  assert.equal(linhas[0].destino, 'Lisboa')
  assert.equal(linhas[0].dataIda, '2026-12-01')
  assert.equal(linhas[1].destino, null)
  assert.equal(linhas[1].viagemId, 99)
  assert.deepEqual(juntarComViagens(undefined, undefined), [])
  assert.equal(juntarComViagens([lembrete(1, 10, 'FALHA')], undefined)[0].destino, null)
})

test('filtro por status', () => {
  const linhas = juntarComViagens([lembrete(1, 10, 'ENVIADO'), lembrete(2, 11, 'FALHA')], [])

  assert.equal(filtrarPorStatus(linhas, '').length, 2)
  assert.deepEqual(filtrarPorStatus(linhas, 'FALHA').map((l) => l.id), [2])
  assert.deepEqual(filtrarPorStatus(linhas, 'SEM_EMAIL'), [])
})

test('ordenação: falhas primeiro, depois sem e-mail e enviados, mais recentes antes', () => {
  const linhas = juntarComViagens(
    [
      lembrete(1, 10, 'ENVIADO'),
      lembrete(2, 11, 'FALHA', { ultimaTentativaEm: '2026-10-27T08:00:00' }),
      lembrete(3, 12, 'SEM_EMAIL'),
      lembrete(4, 13, 'FALHA', { ultimaTentativaEm: '2026-10-28T08:00:00' }),
    ],
    [],
  )

  assert.deepEqual(ordenarPorPendencia(linhas).map((l) => l.id), [4, 2, 3, 1])
  assert.deepEqual(linhas.map((l) => l.id), [1, 2, 3, 4])
})

test('orientação ao atendente por situação', () => {
  assert.match(orientacaoDoLembrete(lembrete(1, 1, 'ENVIADO')), /Nenhuma ação/)
  assert.match(orientacaoDoLembrete(lembrete(1, 1, 'SEM_EMAIL')), /outro canal/)
  assert.match(orientacaoDoLembrete(lembrete(1, 1, 'FALHA', { tentativas: 1 })), /próximo envio/)
  assert.match(orientacaoDoLembrete(lembrete(1, 1, 'FALHA', { tentativas: MAX_TENTATIVAS })), /esgotadas/)
})

test('tom do selo por status', () => {
  assert.equal(tomDoLembrete('ENVIADO'), 'confirmada')
  assert.equal(tomDoLembrete('FALHA'), 'atrasada')
  assert.equal(tomDoLembrete('SEM_EMAIL'), 'pendente')
  assert.equal(tomDoLembrete('X'), 'neutral')
})
