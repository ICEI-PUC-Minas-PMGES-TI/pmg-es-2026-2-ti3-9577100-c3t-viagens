package backend.backend.dto;

import backend.backend.enums.StatusSolicitacao;
import java.time.LocalDate;

/**
 * Solicitacao ainda nao finalizada (PENDENTE ou EM_ANALISE), com o tempo em aberto.
 * pacoteNome so vem preenchido quando a solicitacao foi feita a partir de um pacote pronto.
 */
public record CotacaoPendenteDTO(
        Long id,
        String cliente,
        String destino,
        LocalDate dataIda,
        long diasEmAberto,
        StatusSolicitacao status,
        String pacoteNome) {
}