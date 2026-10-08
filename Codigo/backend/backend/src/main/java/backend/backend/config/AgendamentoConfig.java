package backend.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Liga o suporte a @Scheduled (usado pelo LembreteCheckinAgendador). Fica numa classe propria
 * para nao ser preciso alterar BackendApplication.
 */
@Configuration
@EnableScheduling
public class AgendamentoConfig {
}
