const CHAVE_CLIENTE = 'c3t:clienteId'
const CHAVE_NOME = 'c3t:clienteNome'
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