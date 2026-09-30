package backend.backend.dto;

/**
 * Funil de vendas com base no status real das solicitacoes de reserva.
 * O sistema hoje so registra uma solicitacao a partir do momento em que o
 * cliente pede uma cotacao (nao existe um estagio de "lead" anterior a isso,
 * nem um estagio explicito de "proposta enviada"), entao o funil tem 3
 * estagios reais em vez dos 4 do desenho conceitual original:
 *   cotacoesRecebidas (todas as solicitacoes) -> emAtendimento (status
 *   EM_ANALISE ou CONFIRMADA, ou seja, que saíram de PENDENTE) ->
 *   reservasFechadas (status CONFIRMADA).
 */
public record FunilVendasDTO(long cotacoesRecebidas, long emAtendimento, long reservasFechadas) {
}
