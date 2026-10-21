import { request } from './api'

export function enviarMensagemChatbot({ mensagem, contexto = {}, clienteId = null }) {
  return request('/api/chatbot/mensagem', { method: 'POST', body: { mensagem, contexto, clienteId } })
}
