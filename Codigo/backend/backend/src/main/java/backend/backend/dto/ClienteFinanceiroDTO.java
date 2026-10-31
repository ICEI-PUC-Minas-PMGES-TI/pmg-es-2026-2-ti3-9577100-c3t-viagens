package backend.backend.dto;

import java.util.List;

/**
 * Linha da lista da tela Admin > Financeiro: o cliente com suas solicitacoes de reserva
 * e suas viagens (cada uma com o lancamento financeiro, quando existir).
 */
public record ClienteFinanceiroDTO(
        Long clienteId,
        String nome,
        String email,
        String telefone,
        List<SolicitacaoReservaResponseDTO> reservas,
        List<ViagemFinanceiroDTO> viagens) {
}