import { request } from './api'

/** POST /api/auth/login -> LoginResponseDTO ({ token, clienteId, nome }) */
export function login(email, senha) {
  return request('/api/auth/login', { method: 'POST', body: { email, senha } })
}

/** POST /api/admin/auth/login -> AdminLoginResponseDTO ({ token, adminId, nome, tipo }) */
export function loginAdmin(email, senha) {
  return request('/api/admin/auth/login', { method: 'POST', body: { email, senha } })
}

export function logoutAdmin() {
  return request('/api/admin/auth/logout', { method: 'POST' })
}

/**
 * POST /api/auth/redefinir-senha (204, sem corpo).
 * "Esqueci minha senha" sem e-mail: o backend confere e-mail + CPF cadastrados e troca a senha.
 * Erros: 400 com { campo, mensagem } (campo: email | documento | novaSenha | null).
 */
export function redefinirSenha(email, documento, novaSenha) {
  return request('/api/auth/redefinir-senha', {
    method: 'POST',
    body: { email, documento, novaSenha },
  })
}

/**
 * Login unico para a tela /login: tenta como cliente e, se as credenciais nao
 * forem de um cliente, tenta como administrador/atendente.
 * Devolve { perfil: 'cliente' | 'admin', sessao }. Se nenhum dos dois aceitar,
 * lanca o erro do login de cliente (mesma mensagem generica "E-mail ou senha
 * invalidos", sem revelar se o e-mail pertence a equipe).
 */
export async function entrar(email, senha) {
  try {
    return { perfil: 'cliente', sessao: await login(email, senha) }
  } catch (erroCliente) {
    try {
      return { perfil: 'admin', sessao: await loginAdmin(email, senha) }
    } catch {
      throw erroCliente
    }
  }
}