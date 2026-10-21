import { request } from './api'

/**
 * POST /api/chatbot/mensagem — envia uma mensagem ao chatbot e devolve a resposta.
 *
 * O servidor não guarda a conversa: o frontend devolve a cada mensagem o "contexto" que o servidor
 * mandou na resposta anterior (passo da triagem, campos já coletados). Começa vazio ({}).
 *
 * Resposta: { respostas: [texto], opcoes: [rótulos de botões], contexto: {...}, acao }
 *  - respostas: cada item vira um balão. É texto puro: exibir como texto, nunca como HTML.
 *  - opcoes: botões rápidos; ao clicar, envie o próprio rótulo como a próxima mensagem.
 *  - acao: NENHUMA | ENCAMINHAR_ATENDENTE | SOLICITACAO_CRIADA.
 *
 * Erro 400 (erro.status === 400) = mensagem vazia/grande demais ou contexto inválido. A mensagem do
 * erro já vem em português. clienteId é opcional (visitante não tem).
 */
export function enviarMensagemChatbot({ mensagem, contexto = {}, clienteId = null }) {
  return request('/api/chatbot/mensagem', { method: 'POST', body: { mensagem, contexto, clienteId } })
}
