package backend.backend.service;

import backend.backend.event.ViagemCadastradaEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ComissaoEventoListener {

    private static final Logger LOG = LoggerFactory.getLogger(ComissaoEventoListener.class);

    private final ComissaoService comissaoService;

    public ComissaoEventoListener(ComissaoService comissaoService) {
        this.comissaoService = comissaoService;
    }

    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public void aoCadastrarViagem(ViagemCadastradaEvent evento) {
        try {
            comissaoService.calcularAutomatico(evento.viagemId());
        } catch (RuntimeException e) {
            LOG.warn("Nao foi possivel calcular a comissao da viagem {} ({}).",
                    evento.viagemId(), e.getClass().getSimpleName());
        }
    }
}
