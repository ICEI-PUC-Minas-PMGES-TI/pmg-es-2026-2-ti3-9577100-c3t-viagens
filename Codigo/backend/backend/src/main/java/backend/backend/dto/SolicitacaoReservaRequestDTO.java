package backend.backend.dto;

import java.time.LocalDate;
import java.math.BigDecimal;


public record SolicitacaoReservaRequestDTO(
        Long clienteId,
        String destino,
        LocalDate dataIda,
        LocalDate dataVolta,
        BigDecimal numPassageiros,
        String observacoes) {
}
