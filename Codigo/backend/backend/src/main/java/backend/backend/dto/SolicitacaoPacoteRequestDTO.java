package backend.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Pedido do cliente para um pacote pronto. Destino e data de volta vem do pacote
 * (volta = ida + duracao em noites), entao o cliente so informa quando sai e quantos viajam.
 */
public record SolicitacaoPacoteRequestDTO(
        Long clienteId,
        LocalDate dataIda,
        BigDecimal numPassageiros,
        String observacoes) {
}