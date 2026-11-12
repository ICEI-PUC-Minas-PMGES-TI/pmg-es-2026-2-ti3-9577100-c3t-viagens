package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import backend.backend.event.ViagemCadastradaEvent;
import backend.backend.exception.RecursoNaoEncontradoException;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class ComissaoEventoListenerTest {

    private final ComissaoService comissaoService = mock(ComissaoService.class);
    private final ComissaoEventoListener listener = new ComissaoEventoListener(comissaoService);

    @Test
    void chamaOCalculoAutomaticoDaViagemCadastrada() {
        listener.aoCadastrarViagem(new ViagemCadastradaEvent(7L));

        verify(comissaoService).calcularAutomatico(7L);
    }

    @Test
    void nuncaLancaQuandoOCalculoFalha() {
        doThrow(new DataIntegrityViolationException("falha")).when(comissaoService).calcularAutomatico(7L);

        assertDoesNotThrow(() -> listener.aoCadastrarViagem(new ViagemCadastradaEvent(7L)));
    }

    @Test
    void nuncaLancaQuandoAViagemNaoExiste() {
        doThrow(new RecursoNaoEncontradoException("Viagem não encontrada.")).when(comissaoService).calcularAutomatico(8L);

        assertDoesNotThrow(() -> listener.aoCadastrarViagem(new ViagemCadastradaEvent(8L)));
    }

    @Test
    void nuncaLancaQuandoOBancoEstaIndisponivel() {
        doThrow(new IllegalStateException("sem conexao")).when(comissaoService).calcularAutomatico(9L);

        assertDoesNotThrow(() -> listener.aoCadastrarViagem(new ViagemCadastradaEvent(9L)));
    }
}
