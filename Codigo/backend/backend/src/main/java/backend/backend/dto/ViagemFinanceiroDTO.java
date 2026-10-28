package backend.backend.dto;

/**
 * Viagem do cliente na tela de financeiro. pagamento e nulo enquanto a viagem
 * ainda nao tem lancamento financeiro.
 */
public record ViagemFinanceiroDTO(
        ViagemResponseDTO viagem,
        PagamentoResponseDTO pagamento) {
}