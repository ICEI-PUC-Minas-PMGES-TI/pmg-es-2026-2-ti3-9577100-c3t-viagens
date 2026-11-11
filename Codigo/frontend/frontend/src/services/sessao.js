const CHAVE_CLIENTE = 'c3t:clienteId'
const CHAVE_NOME = 'c3t:clienteNome'
const CHAVE_ADMIN_ID = 'c3t:adminId'
const CHAVE_ADMIN_NOME = 'c3t:adminNome'
const CHAVE_ADMIN_TIPO = 'c3t:adminTipo'
const CHAVE_ADMIN_TOKEN = 'c3t:adminToken'
const EVENTO_SESSAO = 'c3t:sessao'

/**
 * Id do cliente autenticado, gravado pelo modulo de login (LoginResponseDTO).
 * Enquanto o login nao existe, retorna null e a solicitacao e enviada como visitante.
 */
export function getClienteId() {
  const valor = localStorage.getItem(CHAVE_CLIENTE)
  return valor ? Number(valor) : null
}

/** Nome do cliente autenticado, para saudacoes no header e na area do cliente. */
export function getClienteNome() {
  return localStorage.getItem(CHAVE_NOME)
}

export function estaAutenticado() {
  return getClienteId() !== null
}

/**
 * Inicia a sessao a partir do LoginResponseDTO ({ token, clienteId, nome }).
 * O token nao e usado hoje (o AuthService ainda nao valida requisicoes futuras),
 * mas clienteId/nome sao os dados que o restante do app consome.
 */
export function iniciarSessao({ clienteId, nome } = {}) {
  if (clienteId == null) return

  limparSessaoAdmin()
  localStorage.setItem(CHAVE_CLIENTE, String(clienteId))
  if (nome) {
    localStorage.setItem(CHAVE_NOME, nome)
  } else {
    localStorage.removeItem(CHAVE_NOME)
  }
  window.dispatchEvent(new Event(EVENTO_SESSAO))
}

export function encerrarSessao() {
  localStorage.removeItem(CHAVE_CLIENTE)
  localStorage.removeItem(CHAVE_NOME)
  window.dispatchEvent(new Event(EVENTO_SESSAO))
}

function limparSessaoAdmin() {
  localStorage.removeItem(CHAVE_ADMIN_ID)
  localStorage.removeItem(CHAVE_ADMIN_NOME)
  localStorage.removeItem(CHAVE_ADMIN_TIPO)
  localStorage.removeItem(CHAVE_ADMIN_TOKEN)
}

export function getAdminId() {
  const valor = localStorage.getItem(CHAVE_ADMIN_ID)
  return valor ? Number(valor) : null
}

export function getAdminToken() {
  return localStorage.getItem(CHAVE_ADMIN_TOKEN)
}

/** Nome do administrador/atendente autenticado (painel /admin). */
export function getAdminNome() {
  return localStorage.getItem(CHAVE_ADMIN_NOME)
}

/** Perfil do usuario do painel: 'ADMINISTRADOR' ou 'ATENDENTE'. */
export function getAdminTipo() {
  return localStorage.getItem(CHAVE_ADMIN_TIPO)
}

export function adminEstaAutenticado() {
  return localStorage.getItem(CHAVE_ADMIN_ID) !== null
}

/**
 * Inicia a sessao do painel administrativo a partir do AdminLoginResponseDTO
 * ({ token, adminId, nome, tipo }). E independente da sessao do cliente: o id do
 * admin nunca vai para c3t:clienteId (que e usado nas solicitacoes de reserva).
 * Entrar como admin encerra uma eventual sessao de cliente na mesma aba.
 */
export function iniciarSessaoAdmin({ adminId, nome, tipo, token } = {}) {
  if (adminId == null) return

  localStorage.removeItem(CHAVE_CLIENTE)
  localStorage.removeItem(CHAVE_NOME)
  localStorage.setItem(CHAVE_ADMIN_ID, String(adminId))
  localStorage.setItem(CHAVE_ADMIN_NOME, nome ?? '')
  localStorage.setItem(CHAVE_ADMIN_TIPO, tipo ?? '')
  if (token) {
    localStorage.setItem(CHAVE_ADMIN_TOKEN, token)
  } else {
    localStorage.removeItem(CHAVE_ADMIN_TOKEN)
  }
  window.dispatchEvent(new Event(EVENTO_SESSAO))
}

export function encerrarSessaoAdmin() {
  limparSessaoAdmin()
  window.dispatchEvent(new Event(EVENTO_SESSAO))
}

/**
 * Notifica quando a sessao muda (login/logout nesta aba ou em outra aba),
 * para o Header e outras telas atualizarem sem precisar recarregar a pagina.
 */
export function aoMudarSessao(callback) {
  window.addEventListener(EVENTO_SESSAO, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(EVENTO_SESSAO, callback)
    window.removeEventListener('storage', callback)
  }
}