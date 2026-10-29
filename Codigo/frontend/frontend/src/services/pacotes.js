import { request } from './api'

/**
 * GET /api/pacotes — pacotes que o cliente pode solicitar hoje (ativos e dentro da vigência),
 * em ordem alfabética. Não traz dados internos (fornecedor, situação).
 * Item: { id, nome, destino, descricao, duracaoNoites, modalTransporte, companhia,
 *         valorPorPessoa, itensIncluidos, disponivelDe, disponivelAte }.
 */
export function listarPacotesDisponiveis() {
  return request('/api/pacotes')
}

/**
 * POST /api/pacotes/{id}/solicitacoes — o cliente solicita o pacote. Corpo:
 * { clienteId, dataIda, numPassageiros, observacoes }. O destino, a data de volta e o valor
 * vêm do pacote. Devolve a solicitação criada (PENDENTE), a mesma de /api/solicitacoes-reserva.
 * Erros 400 apontam o campo (clienteId, dataIda, numPassageiros, observacoes ou pacote).
 */
export function solicitarPacote(pacoteId, solicitacao) {
  return request(`/api/pacotes/${pacoteId}/solicitacoes`, { method: 'POST', body: solicitacao })
}

/** GET /api/pacotes/admin — todos os pacotes, inclusive inativos e vencidos, com os dados internos. */
export function listarPacotesAdmin() {
  return request('/api/pacotes/admin')
}

/** GET /api/pacotes/admin/{id} — um pacote completo (404 se foi excluído). */
export function buscarPacoteAdmin(id) {
  return request(`/api/pacotes/admin/${id}`)
}

/**
 * POST /api/pacotes — cadastra um pacote. Corpo: { nome, destino, descricao, duracaoNoites,
 * modalTransporte, companhia, fornecedorNome, valorPorPessoa, itensIncluidos, disponivelDe,
 * disponivelAte, ativo }. Só nome, destino, duracaoNoites, modalTransporte e valorPorPessoa
 * são obrigatórios.
 */
export function cadastrarPacote(pacote) {
  return request('/api/pacotes', { method: 'POST', body: pacote })
}

/** PUT /api/pacotes/{id} — edição completa; mesmo corpo do POST. */
export function atualizarPacote(id, pacote) {
  return request(`/api/pacotes/${id}`, { method: 'PUT', body: pacote })
}

/** PATCH /api/pacotes/{id}/ativo — ativa ou inativa o pacote sem reenviar os demais campos. */
export function alterarPacoteAtivo(id, ativo) {
  return request(`/api/pacotes/${id}/ativo`, { method: 'PATCH', body: { ativo } })
}

/** DELETE /api/pacotes/{id} — responde 204. Solicitações já feitas não são afetadas. */
export function excluirPacote(id) {
  return request(`/api/pacotes/${id}`, { method: 'DELETE' })
}