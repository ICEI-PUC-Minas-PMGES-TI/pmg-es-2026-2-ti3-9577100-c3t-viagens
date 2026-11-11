import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PERFIS,
  ROTULO_PERFIL,
  contarAtivos,
  filtrarUsuarios,
  formDoUsuario,
  formUsuarioVazio,
  iniciais,
  montarUsuario,
  tamanhoEmBytes,
  validarUsuario,
} from '../src/utils/usuario.js'

function formValido(sobrescrever = {}) {
  return { nome: 'Ana Souza', email: 'ana@c3t.com', tipo: 'ATENDENTE', senha: 'segredo1', ativo: true, ...sobrescrever }
}

const usuarios = [
  { id: 1, nome: 'Ana Souza', email: 'ana@c3t.com', tipo: 'ADMINISTRADOR', ativo: true },
  { id: 2, nome: 'Bruno Lima', email: 'bruno@c3t.com', tipo: 'ATENDENTE', ativo: true },
  { id: 3, nome: 'Cláudia Dias', email: 'claudia@c3t.com', tipo: 'ATENDENTE', ativo: false },
]

test('usuário: formulário completo e válido não tem erros', () => {
  assert.deepEqual(validarUsuario(formValido()), {})
})

test('usuário: no cadastro todos os campos, inclusive a senha inicial, são obrigatórios', () => {
  assert.deepEqual(Object.keys(validarUsuario(formUsuarioVazio())).sort(), ['email', 'nome', 'senha', 'tipo'])
})

test('usuário: na edição a senha é opcional', () => {
  assert.deepEqual(validarUsuario(formValido({ senha: '' }), { editando: true }), {})
  assert.equal(validarUsuario(formValido({ senha: '   ' }), { editando: true }).senha, undefined)
  assert.ok(validarUsuario(formValido({ senha: '123' }), { editando: true }).senha)
})

test('usuário: rejeita nome em branco ou grande demais', () => {
  assert.ok(validarUsuario(formValido({ nome: '   ' })).nome)
  assert.ok(validarUsuario(formValido({ nome: 'x'.repeat(151) })).nome)
  assert.equal(validarUsuario(formValido({ nome: 'x'.repeat(150) })).nome, undefined)
})

test('usuário: rejeita e-mails inválidos', () => {
  for (const email of ['', 'ana', 'ana@', 'ana@c3t', '@c3t.com', 'ana @c3t.com']) {
    assert.ok(validarUsuario(formValido({ email })).email, email)
  }
  assert.ok(validarUsuario(formValido({ email: `${'a'.repeat(145)}@c3t.com` })).email)
  assert.equal(validarUsuario(formValido({ email: 'ana@c3t.com.br' })).email, undefined)
})

test('usuário: só aceita os perfis conhecidos', () => {
  assert.equal(validarUsuario(formValido({ tipo: 'ADMINISTRADOR' })).tipo, undefined)
  for (const tipo of ['', 'GERENTE', 'atendente', undefined]) {
    assert.ok(validarUsuario(formValido({ tipo })).tipo, String(tipo))
  }
  assert.deepEqual(PERFIS.map((perfil) => perfil.value), ['ADMINISTRADOR', 'ATENDENTE'])
  assert.equal(ROTULO_PERFIL.ATENDENTE, 'Atendente')
})

test('usuário: senha com mínimo de 6 caracteres e no máximo 72 bytes', () => {
  assert.ok(validarUsuario(formValido({ senha: '12345' })).senha)
  assert.equal(validarUsuario(formValido({ senha: '123456' })).senha, undefined)
  assert.equal(validarUsuario(formValido({ senha: 'a'.repeat(72) })).senha, undefined)
  assert.ok(validarUsuario(formValido({ senha: 'a'.repeat(73) })).senha)
  assert.ok(validarUsuario(formValido({ senha: 'é'.repeat(37) })).senha)
  assert.equal(tamanhoEmBytes('é'), 2)
})

test('usuário: monta o corpo do cadastro com a senha e o e-mail normalizado', () => {
  assert.deepEqual(montarUsuario(formValido({ nome: '  Ana Souza ', email: ' ANA@C3T.com ' })), {
    nome: 'Ana Souza',
    email: 'ana@c3t.com',
    tipo: 'ATENDENTE',
    ativo: true,
    senha: 'segredo1',
  })
})

test('usuário: na edição só envia a senha quando ela foi preenchida', () => {
  assert.equal('senha' in montarUsuario(formValido({ senha: '' }), { editando: true }), false)
  assert.equal(montarUsuario(formValido({ senha: 'novasenha' }), { editando: true }).senha, 'novasenha')
})

test('usuário: o formulário de edição parte do usuário sem trazer senha', () => {
  const form = formDoUsuario(usuarios[2])
  assert.deepEqual(form, { nome: 'Cláudia Dias', email: 'claudia@c3t.com', tipo: 'ATENDENTE', senha: '', ativo: false })
  assert.equal(formDoUsuario({ nome: 'Antigo', email: 'a@b.com', tipo: 'ATENDENTE' }).ativo, true)
})

test('usuário: filtra por busca (sem acento e sem diferenciar maiúsculas) e por perfil', () => {
  assert.deepEqual(filtrarUsuarios(usuarios, {}).map((u) => u.id), [1, 2, 3])
  assert.deepEqual(filtrarUsuarios(usuarios, { busca: 'CLAUDIA' }).map((u) => u.id), [3])
  assert.deepEqual(filtrarUsuarios(usuarios, { busca: 'c3t.com' }).map((u) => u.id), [1, 2, 3])
  assert.deepEqual(filtrarUsuarios(usuarios, { busca: 'bruno', perfil: 'ATENDENTE' }).map((u) => u.id), [2])
  assert.deepEqual(filtrarUsuarios(usuarios, { perfil: 'ADMINISTRADOR' }).map((u) => u.id), [1])
  assert.deepEqual(filtrarUsuarios(usuarios, { busca: 'bruno', perfil: 'ADMINISTRADOR' }), [])
})

test('usuário: conta ativos e gera as iniciais do avatar', () => {
  assert.equal(contarAtivos(usuarios), 2)
  assert.equal(contarAtivos([{ id: 9 }]), 1)
  assert.equal(iniciais('Ana Maria Souza'), 'AS')
  assert.equal(iniciais('ana'), 'A')
  assert.equal(iniciais('   '), '?')
})
