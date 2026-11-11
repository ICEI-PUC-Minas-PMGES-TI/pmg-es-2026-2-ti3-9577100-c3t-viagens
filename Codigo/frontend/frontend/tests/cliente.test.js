import test from 'node:test'
import assert from 'node:assert/strict'
import { formClienteVazio, montarClienteInterno, validarClienteInterno } from '../src/utils/cliente.js'
import { mascaraCpf, mascaraTelefone } from '../src/utils/format.js'

const CPF_VALIDO = '529.982.247-25'

function formValido(sobrescrever = {}) {
  return { nome: 'Maria Souza', email: 'maria@email.com', telefone: '(31) 99999-1234', documento: CPF_VALIDO, preferencias: 'janela', ...sobrescrever }
}

test('cliente interno: formulário completo e válido não tem erros', () => {
  assert.deepEqual(validarClienteInterno(formValido()), {})
})

test('cliente interno: só nome e e-mail são obrigatórios', () => {
  assert.deepEqual(validarClienteInterno(formValido({ telefone: '', documento: '', preferencias: '' })), {})
  assert.deepEqual(Object.keys(validarClienteInterno(formClienteVazio())).sort(), ['email', 'nome'])
})

test('cliente interno: rejeita nome em branco ou grande demais', () => {
  assert.ok(validarClienteInterno(formValido({ nome: '   ' })).nome)
  assert.ok(validarClienteInterno(formValido({ nome: 'x'.repeat(151) })).nome)
  assert.equal(validarClienteInterno(formValido({ nome: 'x'.repeat(150) })).nome, undefined)
})

test('cliente interno: rejeita e-mails inválidos', () => {
  for (const email of ['', 'maria', 'maria@', 'maria@email', '@email.com', 'maria @email.com', 'a@b.c d']) {
    assert.ok(validarClienteInterno(formValido({ email })).email, email)
  }
  assert.ok(validarClienteInterno(formValido({ email: `${'a'.repeat(145)}@e.com` })).email)
  assert.equal(validarClienteInterno(formValido({ email: '  maria@email.com  ' })).email, undefined)
})

test('cliente interno: telefone opcional, com 10 ou 11 dígitos', () => {
  for (const telefone of ['(31) 3333-4444', '(31) 99999-4444', '3133334444', '31999994444']) {
    assert.equal(validarClienteInterno(formValido({ telefone })).telefone, undefined, telefone)
  }
  for (const telefone of ['123', '(31) 9999-444', '319999944445', '(31) 99999-44444']) {
    assert.ok(validarClienteInterno(formValido({ telefone })).telefone, telefone)
  }
})

test('cliente interno: CPF opcional, mas validado quando informado', () => {
  assert.equal(validarClienteInterno(formValido({ documento: '52998224725' })).documento, undefined)
  for (const documento of ['529.982.247-26', '111.111.111-11', '1234', '000.000.000-00', 'abc']) {
    assert.ok(validarClienteInterno(formValido({ documento })).documento, documento)
  }
})

test('cliente interno: preferências até 500 caracteres', () => {
  assert.equal(validarClienteInterno(formValido({ preferencias: 'x'.repeat(500) })).preferencias, undefined)
  assert.ok(validarClienteInterno(formValido({ preferencias: 'x'.repeat(501) })).preferencias)
})

test('cliente interno: entradas ausentes não quebram a validação', () => {
  assert.doesNotThrow(() => validarClienteInterno({}))
  assert.ok(validarClienteInterno({}).nome)
})

test('cliente interno: monta o corpo do pedido sem máscara e com nulos nos opcionais', () => {
  assert.deepEqual(montarClienteInterno(formValido({ nome: '  Maria  ', email: ' maria@email.com ' })), {
    nome: 'Maria',
    email: 'maria@email.com',
    telefone: '(31) 99999-1234',
    documento: '52998224725',
    preferencias: 'janela',
  })
  assert.deepEqual(montarClienteInterno(formValido({ telefone: ' ', documento: '', preferencias: '  ' })), {
    nome: 'Maria Souza',
    email: 'maria@email.com',
    telefone: null,
    documento: null,
    preferencias: null,
  })
})

test('máscara de CPF: formata aos poucos e ignora o que não é dígito', () => {
  assert.equal(mascaraCpf(''), '')
  assert.equal(mascaraCpf('529'), '529')
  assert.equal(mascaraCpf('5299'), '529.9')
  assert.equal(mascaraCpf('529982'), '529.982')
  assert.equal(mascaraCpf('5299822'), '529.982.2')
  assert.equal(mascaraCpf('52998224725'), '529.982.247-25')
  assert.equal(mascaraCpf('529.982.247-25'), '529.982.247-25')
  assert.equal(mascaraCpf('52998224725999'), '529.982.247-25')
  assert.equal(mascaraCpf('abc529x'), '529')
})

test('máscara de telefone: 10 e 11 dígitos e limite de 11', () => {
  assert.equal(mascaraTelefone(''), '')
  assert.equal(mascaraTelefone('3'), '(3')
  assert.equal(mascaraTelefone('31'), '(31')
  assert.equal(mascaraTelefone('31999'), '(31) 999')
  assert.equal(mascaraTelefone('3133334444'), '(31) 3333-4444')
  assert.equal(mascaraTelefone('31999994444'), '(31) 99999-4444')
  assert.equal(mascaraTelefone('3199999444455'), '(31) 99999-4444')
  assert.equal(mascaraTelefone('(31) 99999-4444'), '(31) 99999-4444')
})
