package backend.backend.dto;

import backend.backend.enums.StatusLembreteCheckin;
import backend.backend.model.LembreteCheckin;
import java.time.LocalDateTime;

/**
 * Representacao do lembrete de check-in devolvida pela API, usada pelo Atendente
 * para ver falhas e clientes sem e-mail.
 */
public record LembreteCheckinResponseDTO(
        Long id,
        Long viagemId,
        StatusLembreteCheckin status,
        int tentativas,
        LocalDateTime ultimaTentativaEm,
        LocalDateTime enviadoEm) {

    public static LembreteCheckinResponseDTO de(LembreteCheckin lembrete) {
        return new LembreteCheckinResponseDTO(
                lembrete.getId(),
                lembrete.getViagemId(),
                lembrete.getStatus(),
                lembrete.getTentativas(),
                lembrete.getUltimaTentativaEm(),
                lembrete.getEnviadoEm());
    }
}
