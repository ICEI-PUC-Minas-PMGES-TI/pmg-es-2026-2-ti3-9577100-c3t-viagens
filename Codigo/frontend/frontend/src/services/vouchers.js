import { request, urlDaApi } from './api'

/** GET /api/vouchers?clienteId= — vouchers de um cliente (área do cliente). */
export function listarVouchersDoCliente(clienteId) {
  return request(`/api/vouchers?clienteId=${clienteId}`)
}

/**
 * GET /api/vouchers?statusEnvio= — vouchers por situação do envio (PENDENTE, ENVIADO ou FALHA).
 * O backend exige clienteId OU statusEnvio; sem nenhum dos dois responde 400.
 */
export function listarVouchersPorStatus(statusEnvio) {
  return request(`/api/vouchers?statusEnvio=${statusEnvio}`)
}

/**
 * POST /api/vouchers — emite o voucher de uma viagem. Idempotente: se a viagem já tem
 * voucher, devolve o existente. Viagem cancelada responde 400.
 */
export function emitirVoucher(viagemId) {
  return request('/api/vouchers', { method: 'POST', body: { viagemId } })
}

/**
 * POST /api/vouchers/{id}/reenviar — tenta enviar de novo um voucher não enviado. Voucher já
 * ENVIADO é devolvido sem novo envio; há um teto de tentativas (400 ao atingi-lo).
 */
export function reenviarVoucher(id) {
  return request(`/api/vouchers/${id}/reenviar`, { method: 'POST' })
}

/**
 * URL do documento do voucher (HTML com Content-Disposition: attachment). É usada em um link
 * <a href>, não em fetch: o navegador baixa o arquivo sem passar pelo CORS. O clienteId é
 * conferido pelo backend (voucher de outro cliente responde 404).
 */
export function urlDocumentoVoucher(id, clienteId) {
  return urlDaApi(`/api/vouchers/${id}/documento?clienteId=${clienteId}`)
}
