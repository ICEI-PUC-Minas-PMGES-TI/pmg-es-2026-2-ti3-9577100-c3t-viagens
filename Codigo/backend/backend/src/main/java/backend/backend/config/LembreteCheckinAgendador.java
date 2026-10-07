package backend.backend.config;

import backend.backend.service.LembreteCheckinService;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Dispara todo dia, as 8h (horario de Brasilia), o envio dos lembretes de check-in (UC11).
 * A regra fica no LembreteCheckinService; aqui so ha o horario.
 */
@Component
public class LembreteCheckinAgendador {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final LembreteCheckinService lembreteCheckinService;

    public LembreteCheckinAgendador(LembreteCheckinService lembreteCheckinService) {
        this.lembreteCheckinService = lembreteCheckinService;
    }

    @Scheduled(cron = "0 0 8 * * *", zone = "America/Sao_Paulo")
    public void enviarLembretesDoDia() {
        lembreteCheckinService.processarDoDia(LocalDate.now(FUSO));
    }
}
