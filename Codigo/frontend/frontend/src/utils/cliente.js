import { apenasDigitos, cpfValido } from './format.js'

export const MAX_NOME = 150
export const MAX_EMAIL = 150
export const MAX_PREFERENCIAS = 500

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function formClienteVazio() {
  return { nome: '', email: '', telefone: '', documento: '', preferencias: '' }
}

export function validarClienteInterno(form) {
  const erros = {}
  const nome = (form.nome ?? '').trim()
  const email = (form.email ?? '').trim()
  const telefone = apenasDigitos(form.telefone ?? '')
  const documento = (form.documento ?? '').trim()
  const preferencias = (form.preferencias ?? '').trim()

  if (!nome) {
    erros.nome = 'Informe o nome completo.'
  } else if (nome.length > MAX_NOME) {
    erros.nome = `O nome deve ter no máximo ${MAX_NOME} caracteres.`
  }

  if (!email) {
    erros.email = 'Informe o e-mail.'
  } else if (email.length > MAX_EMAIL) {
    erros.email = `O e-mail deve ter no máximo ${MAX_EMAIL} caracteres.`
  } else if (!EMAIL_REGEX.test(email)) {
    erros.email = 'Informe um e-mail válido.'
  }

  if (telefone && telefone.length !== 10 && telefone.length !== 11) {
    erros.telefone = 'Informe o telefone com DDD (10 ou 11 dígitos).'
  }

  if (documento && !cpfValido(documento)) {
    erros.documento = 'Informe um CPF válido.'
  }

  if (preferencias.length > MAX_PREFERENCIAS) {
    erros.preferencias = `As preferências devem ter no máximo ${MAX_PREFERENCIAS} caracteres.`
  }

  return erros
}

export function montarClienteInterno(form) {
  const telefone = (form.telefone ?? '').trim()
  const documento = apenasDigitos(form.documento ?? '')
  const preferencias = (form.preferencias ?? '').trim()
  return {
    nome: (form.nome ?? '').trim(),
    email: (form.email ?? '').trim(),
    telefone: telefone || null,
    documento: documento || null,
    preferencias: preferencias || null,
  }
}
