const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

/**
 * Wrapper das chamadas a API do backend.
 * Devolve o JSON da resposta e, em caso de erro, lanca um Error com a
 * mensagem e o campo apontado pelo backend.
 */
export async function request(path, { method = 'GET', body } = {}) {
  let response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Nao foi possivel falar com o servidor. Tente novamente em instantes.')
  }

  const texto = await response.text()
  const dados = texto ? JSON.parse(texto) : null

  if (!response.ok) {
    const erro = new Error(dados?.mensagem ?? 'Nao foi possivel concluir a operacao.')
    erro.campo = dados?.campo ?? null
    throw erro
  }

  return dados
}
