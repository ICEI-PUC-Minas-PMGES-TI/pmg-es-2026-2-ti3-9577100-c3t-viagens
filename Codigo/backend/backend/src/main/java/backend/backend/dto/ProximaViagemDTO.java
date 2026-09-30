package backend.backend.dto;

import java.time.LocalDate;

/** Solicitacao confirmada/em analise com embarque dentro da janela consultada. */
public record ProximaViagemDTO(Long id, String cliente, String destino, LocalDate dataIda, long diasRestantes) {
}
