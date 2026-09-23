const CHAVE_CLIENTE = 'c3t:clienteId'

/**
 * Id do cliente autenticado, gravado pelo modulo de login (LoginResponseDTO).
 * Enquanto o login nao existe, retorna null e a solicitacao e enviada como visitante.
 */
export function getClienteId() {
  const valor = localStorage.getItem(CHAVE_CLIENTE)
  return valor ? Number(valor) : null
}
