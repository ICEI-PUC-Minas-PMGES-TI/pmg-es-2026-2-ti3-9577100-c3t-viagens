import { adminEstaAutenticado, encerrarSessaoAdmin, getAdminToken } from './sessao'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

/**
 * URL completa de um caminho da API, para usar em links (<a href>) de download, que nao
 * passam pelo fetch do request(). Ex.: urlDaApi('/api/vouchers/1/documento?clienteId=2').
 */
export function urlDaApi(path) {
  return `${API_URL}${path}`
}

/**
 * Wrapper das chamadas a API do backend.
 * Devolve o JSON da resposta e, em caso de erro, lanca um Error com a
 * mensagem e o campo apontado pelo backend.
 */
export async function request(path, { method = 'GET', body } = {}) {
  let response

  // FormData (upload de arquivo) segue sem Content-Type: o navegador define multipart com o boundary.
  const ehUpload = body instanceof FormData

  const token = getAdminToken()
  const headers = {}
  if (body && !ehUpload) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: !body ? undefined : ehUpload ? body : JSON.stringify(body),
    })
  } catch {
    throw new Error('Nao foi possivel falar com o servidor. Tente novamente em instantes.')
  }

  const texto = await response.text()
  const dados = texto ? JSON.parse(texto) : null

  if (!response.ok) {
    if (response.status === 401 && (token || adminEstaAutenticado())) {
      encerrarSessaoAdmin()
      window.location.replace('/login')
    }

    const erro = new Error(dados?.mensagem ?? 'Nao foi possivel concluir a operacao.')
    erro.campo = dados?.campo ?? null
    // Permite a quem chama distinguir, por exemplo, 404 (nao encontrado) de 500 (falha).
    erro.status = response.status
    throw erro
  }

  return dados
}