package backend.backend.dto;

import backend.backend.enums.StatusSolicitacao;
import java.time.LocalDate;

/** Solicitacao ainda nao finalizada (PENDENTE ou EM_ANALISE), com o tempo em aberto. */
public record CotacaoPendenteDTO(
        Long id,
        String cliente,
        String destino,
        LocalDate dataIda,
        long diasEmAberto,
        StatusSolicitacao status) {
}
